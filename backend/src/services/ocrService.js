const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

/**
 * Send cheque image to FastAPI OCR service
 * Returns: { accountNumber, ifscCode, amount, date, payeeName, chequeNumber, confidence, ... }
 */
const extractChequeData = async (imagePath) => {
  const startTime = Date.now();

  try {
    const formData = new FormData();
    formData.append("file", fs.createReadStream(imagePath));

    const response = await axios.post(`${AI_SERVICE_URL}/ocr/extract`, formData, {
      headers: { ...formData.getHeaders() },
      timeout: 30000, // 30 second timeout for OCR
    });

    return {
      success: true,
      data: response.data,
      durationMs: Date.now() - startTime,
    };
  } catch (error) {
    const message = error.response?.data?.detail || error.message || "OCR service unavailable";
    return {
      success: false,
      error: message,
      durationMs: Date.now() - startTime,
    };
  }
};

/**
 * Call agentic pipeline (Phase 2 - CrewAI)
 */
const processWithAgents = async (imagePath, accountId) => {
  const startTime = Date.now();
  try {
    const formData = new FormData();
    formData.append("file", fs.createReadStream(imagePath));
    formData.append("account_id", accountId);

    const response = await axios.post(`${AI_SERVICE_URL}/agents/process`, formData, {
      headers: { ...formData.getHeaders() },
      timeout: 120000, // 2 minute timeout for agents
    });

    return {
      success: true,
      data: response.data,
      durationMs: Date.now() - startTime,
    };
  } catch (error) {
    const message = error.response?.data?.detail || error.message;
    return { success: false, error: message, durationMs: Date.now() - startTime };
  }
};

module.exports = { extractChequeData, processWithAgents };