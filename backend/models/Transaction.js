const mongoose = require("mongoose");

const transactionSchema = new mongoose.Schema(
  {
    transactionCode: {
      type: String,
      unique: true,
      required: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    amount: {
      type: Number,
      required: [true, "Số tiền giao dịch là bắt buộc"],
    },
    paymentMethod: {
      type: String,
      enum: ["vnpay", "momo", "zalopay", "cash", "points"],
      required: [true, "Phương thức thanh toán là bắt buộc"],
    },
    status: {
      type: String,
      enum: ["pending", "success", "failed", "expired", "refunded"],
      default: "pending",
    },
    paymentDate: { type: Date },

    vnpayTxnRef: { type: String },
    vnpayTransactionNo: { type: String },
    vnpayResponseCode: { type: String },
    vnpayBankCode: { type: String },
    vnpayPayDate: { type: String },

    adminNote: { type: String, default: null },
    refundedAt: { type: Date, default: null },
    refundedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    gatewayResponse: {
      type: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

transactionSchema.index({ vnpayTxnRef: 1 });
transactionSchema.index({ bookingId: 1 });
transactionSchema.index({ status: 1, createdAt: -1 });
transactionSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Transaction", transactionSchema);
