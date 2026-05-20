const { makeDecision } = require("../src/services/decisionEngine");

// Mock account objects
const activeAccount = {
  status: "active",
  availableBalancePaise: 100000 * 100, // ₹1,00,000
  accountNumber: "ACC123456789",
};

const frozenAccount = { ...activeAccount, status: "frozen" };
const poorAccount = { ...activeAccount, availableBalancePaise: 500 * 100 }; // ₹500

const today = new Date();
const formatDate = (d) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
const todayStr = formatDate(today);
const oldDate = formatDate(new Date(Date.now() - 100 * 24 * 60 * 60 * 1000)); // 100 days ago
const futureDate = formatDate(new Date(Date.now() + 10 * 24 * 60 * 60 * 1000));

const validData = {
  accountNumber: "ACC123456789",
  amount: 10000, // ₹10,000
  date: todayStr,
  payeeName: "Test Payee",
};

describe("Decision Engine", () => {
  test("PAY — all checks pass with sufficient balance", () => {
    const result = makeDecision(validData, activeAccount, 0.85);
    expect(result.decision).toBe("PAY");
    expect(result.code).toBe("ALL_CHECKS_PASSED");
  });

  test("NO_PAY — low OCR confidence", () => {
    const result = makeDecision(validData, activeAccount, 0.3);
    expect(result.decision).toBe("NO_PAY");
    expect(result.code).toBe("OCR_LOW_CONFIDENCE");
  });

  test("NO_PAY — missing amount field", () => {
    const result = makeDecision({ ...validData, amount: null }, activeAccount, 0.8);
    expect(result.decision).toBe("NO_PAY");
    expect(result.code).toBe("MISSING_FIELDS");
  });

  test("NO_PAY — stale cheque (>90 days)", () => {
    const result = makeDecision({ ...validData, date: oldDate }, activeAccount, 0.8);
    expect(result.decision).toBe("NO_PAY");
    expect(result.code).toBe("STALE_CHEQUE");
  });

  test("NO_PAY — future dated cheque", () => {
    const result = makeDecision({ ...validData, date: futureDate }, activeAccount, 0.8);
    expect(result.decision).toBe("NO_PAY");
    expect(result.code).toBe("FUTURE_DATED");
  });

  test("NO_PAY — frozen account", () => {
    const result = makeDecision(validData, frozenAccount, 0.8);
    expect(result.decision).toBe("NO_PAY");
    expect(result.code).toBe("ACCOUNT_FROZEN");
  });

  test("NO_PAY — insufficient balance", () => {
    const result = makeDecision(validData, poorAccount, 0.8); // ₹500 balance, ₹10,000 cheque
    expect(result.decision).toBe("NO_PAY");
    expect(result.code).toBe("INSUFFICIENT_BALANCE");
  });

  test("NO_PAY — account not found (null)", () => {
    const result = makeDecision(validData, null, 0.8);
    expect(result.decision).toBe("NO_PAY");
    expect(result.code).toBe("ACCOUNT_NOT_FOUND");
  });

  test("MANUAL_REVIEW — account number mismatch", () => {
    const mismatchData = { ...validData, accountNumber: "WRONG123" };
    const result = makeDecision(mismatchData, activeAccount, 0.8);
    expect(result.decision).toBe("MANUAL_REVIEW");
    expect(result.code).toBe("ACCOUNT_MISMATCH");
  });
});