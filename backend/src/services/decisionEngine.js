const MIN_OCR_CONFIDENCE = 0.55;
const CHEQUE_STALE_DAYS = 90;
const MIN_AMOUNT = 1;

const makeDecision = (extractedData, account, ocrConfidence) => {
  if (ocrConfidence < MIN_OCR_CONFIDENCE) {
    return {
      decision: "NO_PAY",
      code: "OCR_LOW_CONFIDENCE",
      reason: `OCR confidence ${(ocrConfidence * 100).toFixed(1)}% is below the ${MIN_OCR_CONFIDENCE * 100}% minimum.`,
    };
  }

  const missingFields = [];
  if (!extractedData.amount) missingFields.push("amount");
  if (!extractedData.accountNumber) missingFields.push("account number");
  if (!extractedData.date) missingFields.push("date");

  if (missingFields.length > 0) {
    return {
      decision: "NO_PAY",
      code: "MISSING_FIELDS",
      reason: `Missing required fields: ${missingFields.join(", ")}`,
    };
  }

  const amount = parseFloat(extractedData.amount);
  if (isNaN(amount) || amount < MIN_AMOUNT) {
    return {
      decision: "NO_PAY",
      code: "INVALID_AMOUNT",
      reason: `Cheque amount is invalid or below minimum (₹${MIN_AMOUNT}).`,
    };
  }

  if (extractedData.date) {
    const chequeDate = parseChequeDate(extractedData.date);
    if (chequeDate) {
      const daysDiff = (Date.now() - chequeDate.getTime()) / (1000 * 60 * 60 * 24);
      if (daysDiff > CHEQUE_STALE_DAYS) {
        return {
          decision: "NO_PAY",
          code: "STALE_CHEQUE",
          reason: `Cheque is ${Math.floor(daysDiff)} days old (limit ${CHEQUE_STALE_DAYS} days).`,
        };
      }
      if (daysDiff < -1) {
        return {
          decision: "NO_PAY",
          code: "FUTURE_DATED",
          reason: `Cheque date ${extractedData.date} is in the future.`,
        };
      }
    }
  }

  if (!account) {
    return { decision: "NO_PAY", code: "ACCOUNT_NOT_FOUND", reason: "Account not found" };
  }
  if (account.status === "frozen") {
    return { decision: "NO_PAY", code: "ACCOUNT_FROZEN", reason: "Account is frozen" };
  }
  if (account.status === "closed") {
    return { decision: "NO_PAY", code: "ACCOUNT_CLOSED", reason: "Account is closed" };
  }

  const amountPaise = Math.round(amount * 100);
  if (account.availableBalancePaise < amountPaise) {
    return {
      decision: "NO_PAY",
      code: "INSUFFICIENT_BALANCE",
      reason: `Available ₹${(account.availableBalancePaise / 100).toFixed(2)} is less than cheque amount ₹${amount.toFixed(2)}`,
    };
  }

  if (extractedData.accountNumber && account.accountNumber) {
    const ocrAcc = extractedData.accountNumber.replace(/\s/g, "");
    const dbAcc = account.accountNumber.replace(/\s/g, "");
    if (ocrAcc !== dbAcc) {
      return {
        decision: "MANUAL_REVIEW",
        code: "ACCOUNT_MISMATCH",
        reason: `Extracted account ${ocrAcc} does not match ${dbAcc}.`,
      };
    }
  }

  return {
    decision: "PAY",
    code: "ALL_CHECKS_PASSED",
    reason: `Checks passed. Available balance ₹${(account.availableBalancePaise / 100).toFixed(2)}.`,
  };
};

const parseChequeDate = (dateStr) => {
  if (!dateStr) return null;
  const patterns = [/(\d{2})[\/\-](\d{2})[\/\-](\d{4})/, /(\d{4})[\/\-](\d{2})[\/\-](\d{2})/];
  for (const regex of patterns) {
    if (regex.test(dateStr)) {
      const date = new Date(dateStr);
      if (!isNaN(date.getTime())) return date;
    }
  }
  return null;
};

module.exports = { makeDecision };
