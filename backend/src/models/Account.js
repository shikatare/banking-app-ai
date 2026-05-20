const mongoose = require("mongoose");

const accountSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    accountNumber: { type: String, required: true, unique: true, index: true },
    ifscCode: { type: String, required: true },
    accountType: { type: String, enum: ["savings", "current", "salary"], default: "savings" },
    // Store in paise (smallest unit) to avoid floating point issues
    // e.g., ₹1000.50 is stored as 100050
    balancePaise: { type: Number, required: true, default: 0, min: 0 },
    availableBalancePaise: { type: Number, required: true, default: 0, min: 0 },
    status: { type: String, enum: ["active", "frozen", "closed"], default: "active" },
    holderName: { type: String, required: true },
  },
  { timestamps: true }
);

// Virtual for balance in rupees
accountSchema.virtual("balance").get(function () {
  return this.balancePaise / 100;
});
accountSchema.virtual("availableBalance").get(function () {
  return this.availableBalancePaise / 100;
});

accountSchema.set("toJSON", { virtuals: true });

module.exports = mongoose.model("Account", accountSchema);