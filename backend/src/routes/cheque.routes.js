const express = require("express");
const { protect } = require("../middleware/auth");
const upload = require("../middleware/upload");
const {
  processCheque,
  getChequeHistory,
  getChequeById,
  getChequeStats,
} = require("../controllers/cheque.controller");

const router = express.Router();

router.use(protect);

router.post("/process", upload.single("file"), processCheque);
router.get("/history", getChequeHistory);
router.get("/stats", getChequeStats);
router.get("/:id", getChequeById);

module.exports = router;
