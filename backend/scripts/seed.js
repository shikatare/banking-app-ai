require("dotenv").config({ path: require("path").join(__dirname, "../.env") });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI || "mongodb://localhost:27017/cheque_db";

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB");

  const db = mongoose.connection.db;
  await db.collection("users").deleteMany({ email: "demo@cheque.ai" });

  const passwordHash = await bcrypt.hash("demo123", 12);
  const user = await db.collection("users").insertOne({
    name: "Demo User",
    email: "demo@cheque.ai",
    passwordHash,
    role: "user",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const accountNumber = "ACC123456789";
  await db.collection("accounts").deleteMany({ accountNumber });
  const account = await db.collection("accounts").insertOne({
    userId: user.insertedId,
    accountNumber,
    ifscCode: "SBIN0001234",
    accountType: "savings",
    holderName: "Demo User",
    balancePaise: 50000000,
    availableBalancePaise: 48000000,
    status: "active",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  await db.collection("cheques").insertMany([
    {
      uploadedBy: user.insertedId,
      accountId: account.insertedId,
      imageUrl: "/uploads/sample_cheque.jpg",
      imageName: "cheque_001.jpg",
      extractedData: {
        accountNumber: "ACC123456789",
        ifscCode: "SBIN0001234",
        amount: 15000,
        date: "15/01/2026",
        payeeName: "Raj Electronics",
        chequeNumber: "000123",
      },
      ocrConfidence: 0.87,
      decision: "PAY",
      decisionCode: "ALL_CHECKS_PASSED",
      decisionReason: "Checks passed.",
      processingMode: "standard",
      processedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(),
    },
    {
      uploadedBy: user.insertedId,
      accountId: account.insertedId,
      imageUrl: "/uploads/sample_cheque2.jpg",
      imageName: "cheque_002.jpg",
      extractedData: {
        accountNumber: "ACC123456789",
        amount: 750000,
        date: "10/01/2026",
        payeeName: "Property Developers Ltd",
        chequeNumber: "000124",
      },
      ocrConfidence: 0.79,
      decision: "NO_PAY",
      decisionCode: "INSUFFICIENT_BALANCE",
      decisionReason: "Insufficient balance for cheque amount.",
      processingMode: "standard",
      processedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(),
    },
  ]);

  console.log("Seed complete: demo@cheque.ai / demo123, account ACC123456789");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
