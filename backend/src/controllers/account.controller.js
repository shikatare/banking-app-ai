const express = require("express");
const { getMyAccount, getTransactions, getActiveLiens } = require("./account.controller");
const { protect } = require("../middleware/auth");

const router = express.Router();
router.use(protect);

router.get("/my", getMyAccount);
router.get("/:id/transactions", getTransactions);
router.get("/:id/liens", getActiveLiens);

module.exports = router;