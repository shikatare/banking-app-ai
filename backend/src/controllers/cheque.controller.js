const path = require("path");
const Cheque = require("../models/Cheque");
const Account = require("../models/Account");
const { extractChequeData, processWithAgents } = require("../services/ocrService");
const { verifyBalance, placeLien } = require("../services/balanceService");
const { makeDecision } = require("../services/decisionEngine");

/**
 * POST /api/v1/cheques/process
 * Full pipeline: upload → OCR → verify → decide → lien → save
 */
const processCheque = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: "Cheque image is required" });
  }

  const useAgents = process.env.AGENT_MODE === "true" || req.query.mode === "agent";
  const processingSteps = [];
  const startTime = Date.now();

  // Create initial cheque record
  const cheque = await Cheque.create({
    uploadedBy: req.user._id,
    imageUrl: `/uploads/${req.file.filename}`,
    imageName: req.file.originalname,
    decision: "PENDING",
    processingMode: useAgents ? "agentic" : "standard",
  });

  const addStep = (step, status, data = null, error = null, durationMs = 0) => {
    processingSteps.push({ step, status, data, error, durationMs, timestamp: new Date() });
  };

  try {
    // ──────────────────────────────────────────────────
    // STEP 1: OCR EXTRACTION
    // ──────────────────────────────────────────────────
    let extractedData, ocrConfidence;

    if (useAgents) {
      // Phase 2: CrewAI agentic pipeline
      const agentResult = await processWithAgents(req.file.path, req.body.accountId);
      if (!agentResult.success) {
        addStep("AGENT_PIPELINE", "failed", null, agentResult.error, agentResult.durationMs);
        await cheque.updateOne({ decision: "NO_PAY", decisionCode: "AGENT_FAILURE", processingSteps });
        return res.status(200).json({
          success: true,
          chequeId: cheque._id,
          decision: "NO_PAY",
          decisionCode: "AGENT_FAILURE",
          reason: agentResult.error,
          processingSteps,
        });
      }
      extractedData = agentResult.data.extractedData;
      ocrConfidence = agentResult.data.confidence;
      addStep("AGENT_PIPELINE", "success", agentResult.data, null, agentResult.durationMs);
    } else {
      // Phase 1: Standard OCR
      const ocrResult = await extractChequeData(req.file.path);
      if (!ocrResult.success) {
        addStep("OCR", "failed", null, ocrResult.error, ocrResult.durationMs);
        await cheque.updateOne({
          decision: "NO_PAY",
          decisionCode: "OCR_SERVICE_ERROR",
          decisionReason: ocrResult.error,
          processingSteps,
          processedAt: new Date(),
        });
        return res.status(200).json({
          success: true,
          chequeId: cheque._id,
          decision: "NO_PAY",
          decisionCode: "OCR_SERVICE_ERROR",
          reason: ocrResult.error,
          processingSteps,
          totalMs: Date.now() - startTime,
        });
      }
      extractedData = ocrResult.data.extractedData;
      ocrConfidence = ocrResult.data.confidence;
      addStep("OCR", "success", ocrResult.data, null, ocrResult.durationMs);
    }

    // ──────────────────────────────────────────────────
    // STEP 2: VALIDATE EXTRACTED FIELDS
    // ──────────────────────────────────────────────────
    addStep("VALIDATION", "success", { fieldsExtracted: Object.keys(extractedData).length });

    // ──────────────────────────────────────────────────
    // STEP 3: FIND ACCOUNT
    // ──────────────────────────────────────────────────
    let account = null;
    if (req.body.accountId) {
      account = await Account.findById(req.body.accountId);
    } else if (extractedData.accountNumber) {
      account = await Account.findOne({ accountNumber: extractedData.accountNumber });
    }

    if (account) {
      addStep("ACCOUNT_LOOKUP", "success", { accountId: account._id, status: account.status });
    } else {
      addStep("ACCOUNT_LOOKUP", "failed", null, "Account not found");
    }

    // ──────────────────────────────────────────────────
    // STEP 4: DECISION ENGINE
    // ──────────────────────────────────────────────────
    const decisionResult = makeDecision(extractedData, account, ocrConfidence);
    addStep("DECISION", "success", decisionResult);

    // ──────────────────────────────────────────────────
    // STEP 5: LIEN PLACEMENT (only if PAY)
    // ──────────────────────────────────────────────────
    let lienId = null;
    if (decisionResult.decision === "PAY" && account) {
      const amountPaise = Math.round(parseFloat(extractedData.amount) * 100);
      const lienResult = await placeLien(account._id, cheque._id, amountPaise);

      if (lienResult.success) {
        lienId = lienResult.lien._id;
        addStep("LIEN_PLACEMENT", "success", { lienId, amountPaise });
      } else {
        // Lien failed (race condition) → downgrade to NO_PAY
        decisionResult.decision = "NO_PAY";
        decisionResult.code = "LIEN_FAILED";
        decisionResult.reason = lienResult.reason;
        addStep("LIEN_PLACEMENT", "failed", null, lienResult.reason);
      }
    }

    // ──────────────────────────────────────────────────
    // STEP 6: PERSIST FINAL RESULT
    // ──────────────────────────────────────────────────
    await cheque.updateOne({
      accountId: account?._id,
      extractedData,
      ocrConfidence,
      decision: decisionResult.decision,
      decisionCode: decisionResult.code,
      decisionReason: decisionResult.reason,
      lienId,
      processingSteps,
      processedAt: new Date(),
    });

    return res.status(200).json({
      success: true,
      chequeId: cheque._id,
      decision: decisionResult.decision,
      decisionCode: decisionResult.code,
      reason: decisionResult.reason,
      extractedData,
      ocrConfidence,
      account: account ? { id: account._id, availableBalance: account.availableBalance } : null,
      lienId,
      processingSteps,
      totalMs: Date.now() - startTime,
    });
  } catch (error) {
    // Ensure cheque record is updated even on unexpected errors
    await cheque.updateOne({
      decision: "NO_PAY",
      decisionCode: "SYSTEM_ERROR",
      decisionReason: error.message,
      processingSteps,
      processedAt: new Date(),
    });
    throw error; // Let global error handler respond
  }
};

// GET /api/v1/cheques/history
const getChequeHistory = async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 10;
  const { decision, dateFrom, dateTo } = req.query;

  const filter = { uploadedBy: req.user._id };
  if (decision) filter.decision = decision;
  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo) filter.createdAt.$lte = new Date(dateTo);
  }

  const [cheques, total] = await Promise.all([
    Cheque.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("accountId", "accountNumber holderName")
      .select("-processingSteps -agentLog"),
    Cheque.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: cheques,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
};

// GET /api/v1/cheques/:id
const getChequeById = async (req, res) => {
  const cheque = await Cheque.findOne({ _id: req.params.id, uploadedBy: req.user._id })
    .populate("accountId", "accountNumber holderName balance availableBalance")
    .populate("uploadedBy", "name email")
    .populate("lienId");

  if (!cheque) {
    return res.status(404).json({ success: false, message: "Cheque not found" });
  }
  res.json({ success: true, data: cheque });
};

// GET /api/v1/cheques/stats
const getChequeStats = async (req, res) => {
  const stats = await Cheque.aggregate([
    { $match: { uploadedBy: req.user._id } },
    {
      $group: {
        _id: "$decision",
        count: { $sum: 1 },
        totalAmount: { $sum: "$extractedData.amount" },
      },
    },
  ]);
  res.json({ success: true, data: stats });
};

module.exports = { processCheque, getChequeHistory, getChequeById, getChequeStats };