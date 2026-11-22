const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  createVnpayUrl,
  vnpayIpn,
  vnpayReturn,
} = require("../controllers/paymentController");

router.post("/create-vnpay-url", protect, createVnpayUrl);

router.get("/vnpay-ipn", vnpayIpn);

router.get("/vnpay-return", vnpayReturn);

module.exports = router;
