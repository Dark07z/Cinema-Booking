const express = require("express");
const router = express.Router();
const {
  createTransaction,
  getUserTransactions,
  getAllTransactions,
  getTransactionById,
  updateTransactionStatus,
} = require("../controllers/transactionController");

const { protect, requireAdmin } = require("../middleware/authMiddleware");

router.post("/", protect, createTransaction);
router.get("/history", protect, getUserTransactions);
router.get("/:id", protect, getTransactionById);

router.get("/admin/all", protect, requireAdmin, getAllTransactions);
router.put("/admin/:id/status", protect, requireAdmin, updateTransactionStatus);

module.exports = router;
