const mongoose = require("mongoose");

const processingStepSchema = new mongoose.Schema(
  {
    step: { type: String, required: true }, // "OCR", "VALIDATION", "BALANCE_CHECK", "LIEN", "DECISION"
    status: { type: String, enum: ["success", "failed", "skipped"], required: true },
    data: { type: mongoose.Schema.Types.Mixed },
    error: { type: String },
    durationMs: { type: Number },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const extractedDataSchema = new mongoose.Schema(
  {
    accountNumber: { type: String },
    ifscCode: { type: String },
    amount: { type: Number }, // In rupees for display
    amountInWords: { type: String },
    date: { type: String },
    payeeName: { type: String },
    drawerName: { type: String },
    micrCode: { type: String },
    chequeNumber: { type: String },
    bankName: { type: String },
  },
  { _id: false }
);

const chequeSchema = new mongoose.Schema(
  {
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account" },
    imageUrl: { type: String, required: true },
    imageName: { type: String },
    extractedData: { type: extractedDataSchema },
    ocrConfidence: { type: Number, min: 0, max: 1, default: 0 },
    decision: {
      type: String,
      enum: ["PAY", "NO_PAY", "PENDING", "MANUAL_REVIEW"],
      default: "PENDING",
    },
    decisionReason: { type: String },
    decisionCode: { type: String }, // e.g., "INSUFFICIENT_BALANCE", "STALE_CHEQUE", "ACCOUNT_FROZEN"
    lienId: { type: mongoose.Schema.Types.ObjectId, ref: "Transaction" },
    processingSteps: [processingStepSchema],
    processingMode: { type: String, enum: ["standard", "agentic"], default: "standard" },
    processedAt: { type: Date },
    agentLog: { type: String }, // Full CrewAI reasoning log
  },
  { timestamps: true }
);

module.exports = mongoose.model("Cheque", chequeSchema);