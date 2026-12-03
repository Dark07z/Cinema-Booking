const express = require("express");
const router = express.Router();
const {
  createTransaction,
  getUserTransactions,
  getAllTransactions,
  getTransactionById,
  updateTransactionStatus,
  queryVnpayTransaction,
} = require("../controllers/transactionController");

const { protect, requireAdmin } = require("../middleware/authMiddleware");

router.post("/", protect, createTransaction);
router.get("/history", protect, getUserTransactions);

router.get("/admin/all", protect, requireAdmin, getAllTransactions);
router.put("/admin/:id/status", protect, requireAdmin, updateTransactionStatus);
router.post("/admin/:id/query-vnpay", protect, requireAdmin, queryVnpayTransaction);

router.get("/:id", protect, getTransactionById);

module.exports = router;
