const { v4: uuidv4 } = require("uuid");
const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");
const User = require("../models/User");
require("../models/Movie");
require("../models/Studio");
require("../models/Bioskop");
const {
  createPaymentUrl,
  verifyReturnUrl,
  getVnpayResponseMessage,
  formatDate,
} = require("../utils/vnpay");
const { calculateOrderTotal } = require("../utils/pricing");
const { emitSeatUpdate } = require("../socket");
const { sendTicketConfirmationEmail } = require("../services/emailService");
const { adjustUserLoyaltyAndSpending } = require("../services/loyaltyService");
const {
  expirePendingTransactions,
  releaseSeatsAndUpdateBooking,
  confirmBookingAndRewardUser,
} = require("../services/bookingLifecycleService");

const VNPAY_MIN_AMOUNT = 5000;

const POPULATE_TRANSACTION_DETAILS = {
  path: "bookingId",
  populate: {
    path: "showtimeId",
    populate: [
      { path: "movieId", select: "title poster duration ageRating" },
      { path: "studioId", select: "name screenType" },
      { path: "bioskopId", select: "name address" },
    ],
  },
};

function getClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  let rawIp = forwarded ? forwarded.split(",")[0].trim() : req.socket?.remoteAddress || "127.0.0.1";
  if (rawIp === "::1") return "127.0.0.1";
  if (rawIp.startsWith("::ffff:")) rawIp = rawIp.slice(7);
  return rawIp || "127.0.0.1";
}

const findPopulatedTransaction = (txId) =>
  Transaction.findById(txId).populate(POPULATE_TRANSACTION_DETAILS);

function buildTransactionResultMessage(transaction, vnpResponseCode) {
  if (!transaction) return "Không tìm thấy giao dịch";
  if (transaction.status === "success") {
    if (transaction.bookingId?.status === "overbooked") {
      return "Thanh toán thành công, nhưng thời gian giữ ghế đã hết và ghế đã được người khác đặt trước. Vui lòng liên hệ quầy/Admin để được đổi suất hoặc hoàn tiền.";
    }
    return "Thanh toán thành công! Vé xem phim của bạn đã được xác nhận.";
  }
  const code = vnpResponseCode || transaction.vnpayResponseCode;
  if (code) return getVnpayResponseMessage(code);
  if (transaction.status === "expired") return "Giao dịch đã hết hạn thanh toán.";
  if (transaction.status === "refunded") return "Giao dịch này đã được hoàn tiền.";
  return "Thanh toán không thành công hoặc giao dịch đã bị hủy.";
}

async function processPaymentResult(vnpParams) {
  if (!verifyReturnUrl(vnpParams)) {
    return { isValid: false, rspCode: "97", message: "Chữ ký bảo mật VNPay không hợp lệ." };
  }

  const {
    vnp_TxnRef: txnRef,
    vnp_ResponseCode: rspCode,
    vnp_TransactionNo: transactionNo,
    vnp_BankCode: bankCode,
    vnp_PayDate: payDate,
  } = vnpParams;
  const vnpAmount = Number(vnpParams.vnp_Amount) / 100;

  const transaction = await Transaction.findOne({ vnpayTxnRef: txnRef });
  if (!transaction) {
    return { isValid: true, rspCode: "01", message: "Không tìm thấy giao dịch trên hệ thống." };
  }

  if (transaction.status !== "pending") {
    const populated = await findPopulatedTransaction(transaction._id);
    return {
      isValid: true,
      rspCode: "02",
      message: buildTransactionResultMessage(populated, rspCode),
      transaction: populated,
      success: transaction.status === "success",
      responseCode: rspCode || transaction.vnpayResponseCode,
    };
  }

  if (!Number.isFinite(vnpAmount) || vnpAmount !== transaction.amount) {
    return {
      isValid: true,
      rspCode: "04",
      message: "Số tiền giao dịch không khớp với đơn đặt vé.",
      transaction,
      success: false,
      responseCode: "04",
    };
  }

  const isPaymentSuccess = rspCode === "00";

  const updatedTransaction = await Transaction.findOneAndUpdate(
    { _id: transaction._id, status: "pending" },
    {
      $set: {
        status: isPaymentSuccess ? "success" : "failed",
        vnpayTransactionNo: transactionNo,
        vnpayResponseCode: rspCode,
        vnpayBankCode: bankCode,
        vnpayPayDate: payDate || formatDate(),
        paymentDate: isPaymentSuccess ? new Date() : null,
        gatewayResponse: vnpParams,
      },
    },
    { returnDocument: "after" }
  );

  if (!updatedTransaction) {
    const existingTx = await findPopulatedTransaction(transaction._id);
    return {
      isValid: true,
      rspCode: "02",
      message: buildTransactionResultMessage(existingTx, rspCode),
      transaction: existingTx,
      success: existingTx?.status === "success",
      responseCode: rspCode || existingTx?.vnpayResponseCode,
    };
  }

  if (isPaymentSuccess) {
    await confirmBookingAndRewardUser({
      bookingId: transaction.bookingId,
      userId: transaction.userId,
      amount: transaction.amount,
    });
  } else {
    const booking = await Booking.findById(transaction.bookingId);
    if (booking && booking.status === "pending") {
      await releaseSeatsAndUpdateBooking(booking, {
        targetStatus: "cancelled",
        cancelReason: getVnpayResponseMessage(rspCode),
      });
    }
  }

  const populated = await findPopulatedTransaction(transaction._id);
  return {
    isValid: true,
    rspCode: "00",
    message: buildTransactionResultMessage(populated, rspCode),
    transaction: populated,
    success: isPaymentSuccess,
    responseCode: rspCode,
  };
}

exports.createVnpayUrl = async (req, res) => {
  try {
    const { bookingId, concessions, discount } = req.body;
    if (!bookingId) {
      return res.status(400).json({ message: "bookingId là bắt buộc" });
    }

    const booking = await Booking.findOne({ _id: bookingId, userId: req.user.id, status: "pending" });
    if (!booking) {
      return res.status(404).json({ message: "Không tìm thấy đơn đặt vé hợp lệ hoặc đơn đã được xử lý" });
    }

    const remainingMs = new Date(booking.expiresAt).getTime() - Date.now();
    if (remainingMs <= 0) {
      return res.status(400).json({ message: "Đơn đặt vé đã hết hạn tạm giữ ghế" });
    }
    if (remainingMs <= 5000) {
      return res.status(400).json({
        message: "Thời gian giữ ghế sắp hết (dưới 5 giây). Vui lòng chọn lại ghế để đảm bảo đủ thời gian thanh toán.",
      });
    }

    const user = await User.findById(req.user.id);
    const ticketTotal = (booking.seats || []).reduce((sum, s) => sum + (s.price || 0), 0);

    const rawConcessionsInput = concessions !== undefined ? concessions : booking.concessions;
    const rawVoucherInput = discount !== undefined ? discount?.voucherCode : booking.discount?.voucherCode;
    const rawPointsInput = discount !== undefined ? discount?.pointsUsed : booking.discount?.pointsUsed;

    const orderCalc = calculateOrderTotal({
      ticketTotal,
      rawConcessions: rawConcessionsInput,
      rawVoucherCode: rawVoucherInput,
      pointsToUse: rawPointsInput,
      userLoyaltyPoints: user?.loyaltyPoints || 0,
    });

    if (orderCalc.finalTotal > 0 && orderCalc.finalTotal < VNPAY_MIN_AMOUNT) {
      return res.status(400).json({
        success: false,
        message: `Cổng VNPay yêu cầu số tiền tối thiểu ${VNPAY_MIN_AMOUNT.toLocaleString("vi-VN")}đ (hoặc giảm về 0đ để đổi hoàn toàn bằng điểm/ưu đãi). Vui lòng điều chỉnh số điểm sử dụng.`,
      });
    }

    if (orderCalc.finalTotal === 0) {
      const confirmedBooking = await Booking.findOneAndUpdate(
        { _id: booking._id, status: "pending" },
        {
          $set: {
            concessions: orderCalc.concessions,
            discount: orderCalc.discount,
            totalPrice: 0,
            status: "confirmed",
          },
        },
        { returnDocument: "after" }
      );

      if (!confirmedBooking) {
        return res.status(409).json({ message: "Đơn đặt vé này đã được xử lý trước đó" });
      }

      await expirePendingTransactions(booking._id, {
        status: "expired",
        note: "Đóng giao dịch chờ cũ do đơn chuyển sang thanh toán 0đ bằng ưu đãi/điểm",
      });

      const transaction = await Transaction.create({
        transactionCode: `TX-${Date.now()}-${uuidv4().slice(0, 4).toUpperCase()}`,
        bookingId: confirmedBooking._id,
        userId: req.user.id,
        amount: 0,
        paymentMethod: "points",
        status: "success",
        paymentDate: new Date(),
      });

      if (confirmedBooking.discount?.pointsUsed > 0) {
        await adjustUserLoyaltyAndSpending({
          userId: req.user.id,
          deltaSpent: 0,
          deltaPoints: -confirmedBooking.discount.pointsUsed,
        });
      }

      emitSeatUpdate(confirmedBooking.showtimeId.toString(), {
        type: "SEATS_BOOKED",
        showtimeId: confirmedBooking.showtimeId.toString(),
        seats: confirmedBooking.seats.map((s) => ({ _id: s.seatId, code: s.code })),
      });

      sendTicketConfirmationEmail(confirmedBooking._id).catch((err) =>
        console.error("[Email Fire-and-forget Error]:", err.message)
      );

      return res.status(200).json({
        success: true,
        isFree: true,
        message: "Đặt vé thành công bằng mã ưu đãi / điểm tích lũy!",
        transactionId: transaction._id,
        bookingCode: confirmedBooking.bookingCode,
      });
    }

    booking.concessions = orderCalc.concessions;
    booking.discount = orderCalc.discount;
    booking.totalPrice = orderCalc.finalTotal;
    await booking.save();

    const txnRef = `VNP-${Date.now()}-${uuidv4().slice(0, 8).toUpperCase()}`;
    const transaction = await Transaction.create({
      transactionCode: `TX-${Date.now()}-${uuidv4().slice(0, 4).toUpperCase()}`,
      bookingId: booking._id,
      userId: req.user.id,
      amount: booking.totalPrice,
      paymentMethod: "vnpay",
      vnpayTxnRef: txnRef,
      status: "pending",
    });

    await expirePendingTransactions(booking._id, {
      status: "expired",
      excludeTransactionId: transaction._id,
      note: "Thay thế bằng phiên thanh toán VNPay mới",
    });

    const paymentUrl = createPaymentUrl({
      ipAddr: getClientIp(req),
      txnRef,
      amount: booking.totalPrice,
      orderInfo: `Thanh toan ve ${booking.bookingCode}`,
      expireDate: booking.expiresAt,
    });

    res.status(200).json({
      success: true,
      message: "Tạo URL thanh toán thành công",
      paymentUrl,
      transactionId: transaction._id,
      transactionCode: transaction.transactionCode,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.vnpayIpn = async (req, res) => {
  try {
    const result = await processPaymentResult(req.query);
    res.status(200).json({
      RspCode: result.isValid ? result.rspCode : "97",
      Message: result.message,
    });
  } catch {
    res.status(200).json({ RspCode: "99", Message: "Lỗi hệ thống" });
  }
};

exports.vnpayReturn = async (req, res) => {
  try {
    const result = await processPaymentResult(req.query);
    if (!result.isValid || result.rspCode === "01" || result.rspCode === "04") {
      return res.status(400).json({
        success: false,
        message: result.message,
        responseCode: req.query.vnp_ResponseCode || result.rspCode,
      });
    }

    res.status(200).json({
      success: result.success,
      message: result.message,
      responseCode: req.query.vnp_ResponseCode || result.responseCode,
      transaction: result.transaction,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.processPaymentResult = processPaymentResult;
