const Account = require("../models/Account");
const Transaction = require("../models/Transaction");

const verifyBalance = async (accountNumber, amountRupees) => {
  const account = await Account.findOne({ accountNumber });

  if (!account) {
    return { valid: false, reason: "ACCOUNT_NOT_FOUND", message: "Account not found" };
  }
  if (account.status === "frozen") {
    return { valid: false, reason: "ACCOUNT_FROZEN", message: "Account is frozen", account };
  }
  if (account.status === "closed") {
    return { valid: false, reason: "ACCOUNT_CLOSED", message: "Account is closed", account };
  }

  const amountPaise = Math.round(amountRupees * 100);
  if (account.availableBalancePaise < amountPaise) {
    return {
      valid: false,
      reason: "INSUFFICIENT_BALANCE",
      message: `Insufficient balance. Available ₹${account.availableBalance.toFixed(2)}, required ₹${amountRupees.toFixed(2)}`,
      account,
    };
  }

  return { valid: true, account, amountPaise };
};

const placeLien = async (accountId, chequeId, amountPaise) => {
  const account = await Account.findOneAndUpdate(
    { _id: accountId, status: "active", availableBalancePaise: { $gte: amountPaise } },
    { $inc: { availableBalancePaise: -amountPaise } },
    { new: true }
  );

  if (!account) {
    return { success: false, reason: "Balance changed during processing" };
  }

  const balanceAfter = account.availableBalancePaise;
  const balanceBefore = balanceAfter + amountPaise;

  try {
    const lien = await Transaction.create({
      accountId,
      chequeId,
      type: "lien_place",
      amountPaise,
      balanceBeforePaise: balanceBefore,
      balanceAfterPaise: balanceAfter,
      description: "Cheque processing lien",
      status: "active",
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    });
    return { success: true, lien };
  } catch (error) {
    await Account.findByIdAndUpdate(accountId, { $inc: { availableBalancePaise: amountPaise } });
    throw error;
  }
};

const releaseLien = async (lienId) => {
  const lien = await Transaction.findOne({ _id: lienId, status: "active" });
  if (!lien) {
    return { success: false, reason: "Lien not found or already released" };
  }

  const account = await Account.findOneAndUpdate(
    { _id: lien.accountId },
    { $inc: { availableBalancePaise: lien.amountPaise } },
    { new: true }
  );

  if (!account) {
    return { success: false, reason: "Account not found" };
  }

  lien.status = "released";
  await lien.save();
  return { success: true };
};

module.exports = { verifyBalance, placeLien, releaseLien };
