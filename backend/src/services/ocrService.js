const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");

const AI_SERVICE_URL = process.env.AI_SERVICE_URL || "http://localhost:8000";

const formatAiServiceError = (error, fallback) => {
  const detail = error.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => d.msg || JSON.stringify(d)).join(", ");
  }
  if (detail && typeof detail === "object") return detail.message || JSON.stringify(detail);
  return error.message || fallback;
};

const extractChequeData = async (imagePath) => {
  const startTime = Date.now();
  try {
    const formData = new FormData();
    formData.append("file", fs.createReadStream(imagePath));

    const response = await axios.post(`${AI_SERVICE_URL}/ocr/extract`, formData, {
      headers: formData.getHeaders(),
      timeout: 30000,
    });

    return { success: true, data: response.data, durationMs: Date.now() - startTime };
  } catch (error) {
    return {
      success: false,
      error: formatAiServiceError(error, "OCR service unavailable"),
      durationMs: Date.now() - startTime,
    };
  }
};

const processWithAgents = async (imagePath, accountId) => {
  const startTime = Date.now();
  try {
    const formData = new FormData();
    formData.append("file", fs.createReadStream(imagePath));
    if (accountId && accountId !== "undefined" && accountId !== "null") {
      formData.append("account_id", String(accountId));
    }

    const response = await axios.post(`${AI_SERVICE_URL}/agents/process`, formData, {
      headers: formData.getHeaders(),
      timeout: 120000,
    });

    return { success: true, data: response.data, durationMs: Date.now() - startTime };
  } catch (error) {
    return {
      success: false,
      error: formatAiServiceError(error, "Agent pipeline unavailable"),
      durationMs: Date.now() - startTime,
    };
  }
};

module.exports = { extractChequeData, processWithAgents };
