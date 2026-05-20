/**
 * Decision Engine
 * Evaluates all extracted cheque data + account status to return PAY or NO_PAY
 * This is the core business logic module.
 */

const MIN_OCR_CONFIDENCE = 0.55; // Below this → reject (unreadable cheque)
const CHEQUE_STALE_DAYS = 90;    // Cheques older than 90 days are stale
const MIN_AMOUNT = 1;             // Minimum cheque amount in rupees

/**
 * Main decision function
 * @param {Object} extractedData - Data from OCR
 * @param {Object} account - Account document from MongoDB
 * @param {number} ocrConfidence - 0 to 1
 * @returns {{ decision: "PAY"|"NO_PAY"|"MANUAL_REVIEW", reason: string, code: string }}
 */
const makeDecision = (extractedData, account, ocrConfidence) => {
  // Rule 1: OCR confidence too low
  if (ocrConfidence < MIN_OCR_CONFIDENCE) {
    return {
      decision: "NO_PAY",
      code: "OCR_LOW_CONFIDENCE",
      reason: `OCR confidence ${(ocrConfidence * 100).toFixed(1)}% is below minimum threshold of ${MIN_OCR_CONFIDENCE * 100}%. Cheque image is unreadable.`,
    };
  }

  // Rule 2: Missing critical fields
  const missingFields = [];
  if (!extractedData.amount) missingFields.push("amount");
  if (!extractedData.accountNumber) missingFields.push("account number");
  if (!extractedData.date) missingFields.push("date");

  if (missingFields.length > 0) {
    return {
      decision: "NO_PAY",
      code: "MISSING_FIELDS",
      reason: `Critical fields could not be extracted: ${missingFields.join(", ")}`,
    };
  }

  // Rule 3: Invalid amount
  const amount = parseFloat(extractedData.amount);
  if (isNaN(amount) || amount < MIN_AMOUNT) {
    return {
      decision: "NO_PAY",
      code: "INVALID_AMOUNT",
      reason: `Cheque amount ₹${extractedData.amount} is invalid or below minimum`,
    };
  }

  // Rule 4: Stale cheque (older than 90 days)
  if (extractedData.date) {
    const chequeDate = parseChequeDate(extractedData.date);
    if (chequeDate) {
      const daysDiff = (Date.now() - chequeDate.getTime()) / (1000 * 60 * 60 * 24);
      if (daysDiff > CHEQUE_STALE_DAYS) {
        return {
          decision: "NO_PAY",
          code: "STALE_CHEQUE",
          reason: `Cheque date ${extractedData.date} is ${Math.floor(daysDiff)} days old. Cheques older than ${CHEQUE_STALE_DAYS} days are not accepted.`,
        };
      }
      // Future-dated cheque
      if (daysDiff < -1) {
        return {
          decision: "NO_PAY",
          code: "FUTURE_DATED",
          reason: `Cheque is dated ${extractedData.date} which is in the future`,
        };
      }
    }
  }

  // Rule 5: Account status checks
  if (!account) {
    return { decision: "NO_PAY", code: "ACCOUNT_NOT_FOUND", reason: "Beneficiary account not found" };
  }
  if (account.status === "frozen") {
    return { decision: "NO_PAY", code: "ACCOUNT_FROZEN", reason: "Account is frozen. Cannot process cheque." };
  }
  if (account.status === "closed") {
    return { decision: "NO_PAY", code: "ACCOUNT_CLOSED", reason: "Account has been closed." };
  }

  // Rule 6: Insufficient balance
  const amountPaise = Math.round(amount * 100);
  if (account.availableBalancePaise < amountPaise) {
    return {
      decision: "NO_PAY",
      code: "INSUFFICIENT_BALANCE",
      reason: `Available balance ₹${(account.availableBalancePaise / 100).toFixed(2)} is less than cheque amount ₹${amount.toFixed(2)}`,
    };
  }

  // Rule 7: Account number mismatch warning → flag for manual review
  if (extractedData.accountNumber && account.accountNumber) {
    // Partial match check (OCR might miss some digits)
    const ocrAcc = extractedData.accountNumber.replace(/\s/g, "");
    const dbAcc = account.accountNumber.replace(/\s/g, "");
    if (ocrAcc !== dbAcc) {
      return {
        decision: "MANUAL_REVIEW",
        code: "ACCOUNT_MISMATCH",
        reason: `OCR extracted account ${ocrAcc} does not match registered account. Manual verification required.`,
      };
    }
  }

  // All rules passed → PAY
  return {
    decision: "PAY",
    code: "ALL_CHECKS_PASSED",
    reason: `All verification checks passed. Balance sufficient (₹${(account.availableBalancePaise / 100).toFixed(2)} available). Cheque is valid.`,
  };
};

/**
 * Parse various date formats from cheque
 */
const parseChequeDate = (dateStr) => {
  if (!dateStr) return null;
  // Try DD/MM/YYYY, DD-MM-YYYY, YYYY-MM-DD formats
  const formats = [
    /(\d{2})[\/\-](\d{2})[\/\-](\d{4})/, // DD/MM/YYYY
    /(\d{4})[\/\-](\d{2})[\/\-](\d{2})/, // YYYY-MM-DD
  ];
  for (const regex of formats) {
    const match = dateStr.match(regex);
    if (match) {
      const date = new Date(dateStr);
      if (!isNaN(date.getTime())) return date;
    }
  }
  return null;
};

module.exports = { makeDecision };