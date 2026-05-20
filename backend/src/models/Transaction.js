const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    accountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account", required: true, index: true },
    chequeId: { type: mongoose.Schema.Types.ObjectId, ref: "Cheque" },
    type: {
      type: String,
      enum: ["lien_place", "lien_release", "debit", "credit"],
      required: true,
    },
    amountPaise: { type: Number, required: true }, // Always in paise
    balanceBeforePaise: { type: Number, required: true },
    balanceAfterPaise: { type: Number, required: true },
    description: { type: String },
    status: { type: String, enum: ["active", "released", "settled"], default: "active" },
    expiresAt: { type: Date }, // For liens - auto-expire after N days
  },
  { timestamps: true }
);

// Virtual for amount in rupees
transactionSchema.virtual("amount").get(function () {
  return this.amountPaise / 100;
});
transactionSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Transaction", transactionSchema);