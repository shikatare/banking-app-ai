const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Account = require("../models/Account");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

// POST /api/v1/auth/register
const register = async (req, res) => {
  const { name, email, password, role } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: "Name, email, and password are required" });
  }
  if (password.length < 6) {
    return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
  }

  const user = await User.create({
    name,
    email,
    passwordHash: password, // Pre-save hook will hash it
    role: role === "admin" ? "user" : role || "user", // Prevent self-assigning admin
  });

  // Auto-create a demo account for the user
  const accountNumber = `ACC${Date.now()}${Math.floor(Math.random() * 1000)}`;
  await Account.create({
    userId: user._id,
    accountNumber,
    ifscCode: "DEMO0001234",
    holderName: name,
    balancePaise: 500000 * 100, // ₹5,00,000 demo balance in paise
    availableBalancePaise: 500000 * 100,
    accountType: "savings",
  });

  const token = generateToken(user._id);
  res.status(201).json({ success: true, token, user });
};

// POST /api/v1/auth/login
const login = async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ success: false, message: "Email and password are required" });
  }

  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: "Invalid email or password" });
  }

  const token = generateToken(user._id);
  res.json({ success: true, token, user });
};

// GET /api/v1/auth/me
const getMe = async (req, res) => {
  const account = await Account.findOne({ userId: req.user._id });
  res.json({ success: true, user: req.user, account });
};

module.exports = { register, login, getMe };