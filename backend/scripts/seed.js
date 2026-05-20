/**
 * Seed Script — Run once to populate demo data
 * Usage: node backend/scripts/seed.js
 *
 * Creates:
 *  - 1 demo user (demo@cheque.ai / demo123)
 *  - 1 bank account with ₹5,00,000 balance
 *  - 3 sample cheque records
 */

require("dotenv").config({ path: "./backend/.env" });
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/cheque_db";

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log("✅ Connected to MongoDB");

  const db = mongoose.connection.db;

  // Clear existing demo data
  await db.collection("users").deleteMany({ email: "demo@cheque.ai" });

  // Create demo user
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

  // Create demo account
  const accountNumber = "ACC123456789";
  await db.collection("accounts").deleteMany({ accountNumber });
  const account = await db.collection("accounts").insertOne({
    userId: user.insertedId,
    accountNumber,
    ifscCode: "DEMO0001234",
    accountType: "savings",
    holderName: "Demo User",
    balancePaise: 50000000,        // ₹5,00,000
    availableBalancePaise: 48000000, // ₹4,80,000 (₹20,000 in lien)
    status: "active",
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Sample cheque records
  const sampleCheques = [
    {
      uploadedBy: user.insertedId,
      accountId: account.insertedId,
      imageUrl: "/uploads/sample_cheque.jpg",
      imageName: "cheque_001.jpg",
      extractedData: {
        accountNumber: "ACC123456789",
        ifscCode: "DEMO0001234",
        amount: 15000,
        date: "15/01/2026",
        payeeName: "Raj Electronics",
        chequeNumber: "000123",
        micrCode: "110001234",
      },
      ocrConfidence: 0.87,
      decision: "PAY",
      decisionCode: "ALL_CHECKS_PASSED",
      decisionReason: "All verification checks passed. Balance sufficient. Cheque is valid.",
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
      decisionReason: "Available balance ₹4,80,000.00 is less than cheque amount ₹7,50,000.00",
      processingMode: "standard",
      processedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
      updatedAt: new Date(),
    },
    {
      uploadedBy: user.insertedId,
      accountId: account.insertedId,
      imageUrl: "/uploads/sample_cheque3.jpg",
      imageName: "cheque_003.jpg",
      extractedData: {
        accountNumber: "ACC123456789",
        amount: 5000,
        date: "18/05/2026",
        payeeName: "Office Supplies Co",
        chequeNumber: "000125",
      },
      ocrConfidence: 0.91,
      decision: "PAY",
      decisionCode: "ALL_CHECKS_PASSED",
      decisionReason: "All verification checks passed.",
      processingMode: "standard",
      processedAt: new Date(),
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  await db.collection("cheques").insertMany(sampleCheques);

  console.log("✅ Seed complete!");
  console.log("   Demo login: sia@cheque.xybank / hurray100");
  console.log("   Account: AUC123456789 | Balance: ₹5,00,000");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});