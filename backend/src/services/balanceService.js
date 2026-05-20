const mongoose = require("mongoose");
const Account = require("../models/Account");
const Transaction = require("../models/Transaction");

/**
 * Verify account exists, is active, and has sufficient balance
 */
const verifyBalance = async (accountNumber, amountRupees) => {
  const account = await Account.findOne({ accountNumber });

  if (!account) {
    return { valid: false, reason: "ACCOUNT_NOT_FOUND", message: "Account number not found in system" };
  }
  if (account.status === "frozen") {
    return { valid: false, reason: "ACCOUNT_FROZEN", message: "Account is currently frozen", account };
  }
  if (account.status === "closed") {
    return { valid: false, reason: "ACCOUNT_CLOSED", message: "Account has been closed", account };
  }

  const amountPaise = Math.round(amountRupees * 100);
  if (account.availableBalancePaise < amountPaise) {
    return {
      valid: false,
      reason: "INSUFFICIENT_BALANCE",
      message: `Insufficient balance. Available: ₹${account.availableBalance.toFixed(2)}, Required: ₹${amountRupees.toFixed(2)}`,
      account,
    };
  }

  return { valid: true, account, amountPaise };
};

/**
 * Place a lien (hold) on the account — ATOMIC operation using MongoDB session
 */
const placeLien = async (accountId, chequeId, amountPaise) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const account = await Account.findById(accountId).session(session);

    if (!account || account.availableBalancePaise < amountPaise) {
      await session.abortTransaction();
      return { success: false, reason: "Balance changed during processing" };
    }

    const balanceBefore = account.availableBalancePaise;
    account.availableBalancePaise -= amountPaise;
    await account.save({ session });

    // Create lien transaction record
    const lienTransaction = await Transaction.create(
      [
        {
          accountId,
          chequeId,
          type: "lien_place",
          amountPaise,
          balanceBeforePaise: balanceBefore,
          balanceAfterPaise: account.availableBalancePaise,
          description: `Lien placed for cheque processing`,
          status: "active",
          expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
        },
      ],
      { session }
    );

    await session.commitTransaction();
    return { success: true, lien: lienTransaction[0] };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

/**
 * Release a lien (restore available balance)
 */
const releaseLien = async (lienId) => {
  const lien = await Transaction.findById(lienId);
  if (!lien || lien.status !== "active") {
    return { success: false, reason: "Lien not found or already released" };
  }

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const account = await Account.findById(lien.accountId).session(session);
    account.availableBalancePaise += lien.amountPaise;
    await account.save({ session });

    lien.status = "released";
    await lien.save({ session });

    await session.commitTransaction();
    return { success: true };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

module.exports = { verifyBalance, placeLien, releaseLien };