const { v4: uuidv4 } = require("uuid");
const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");
const Showtime = require("../models/Showtime");
const User = require("../models/User");
require("../models/Movie");
require("../models/Studio");
require("../models/Bioskop");
const { createPaymentUrl, verifyReturnUrl } = require("../utils/vnpay");
const { calculateOrderTotal } = require("../utils/pricing");
const { emitSeatUpdate } = require("../socket");
const { sendTicketConfirmationEmail } = require("../services/emailService");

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
  const rawIp = forwarded ? forwarded.split(",")[0].trim() : req.socket?.remoteAddress || "127.0.0.1";
  return rawIp === "::1" || rawIp.startsWith("::ffff:") ? "127.0.0.1" : rawIp;
}

const findPopulatedTransaction = (txId) =>
  Transaction.findById(txId).populate(POPULATE_TRANSACTION_DETAILS);

async function handleSuccessfulPayment(transaction, vnpParams, transactionNo, bankCode) {
  const booking = await Booking.findById(transaction.bookingId);
  if (!booking) return;

  if (booking.status === "expired" || booking.status === "cancelled") {
    const seatIds = booking.seats.map((s) => s.seatId);
    const reLocked = await Showtime.findOneAndUpdate(
      { _id: booking.showtimeId, bookedSeats: { $nin: seatIds } },
      { $push: { bookedSeats: { $each: seatIds } } }
    );

    booking.status = reLocked ? "confirmed" : "overbooked";
    await booking.save();
    if (!reLocked) {
      console.warn(`[Overbooking] Booking ${booking.bookingCode} đã bị đặt mất trong lúc hết hạn!`);
    }
  } else {
    booking.status = "confirmed";
    await booking.save();
  }

  if (booking.status === "confirmed") {
    emitSeatUpdate(booking.showtimeId.toString(), {
      type: "SEATS_BOOKED",
      showtimeId: booking.showtimeId.toString(),
      seats: booking.seats.map((s) => ({ _id: s.seatId, code: s.code })),
    });

    sendTicketConfirmationEmail(booking._id).catch((err) =>
      console.error("[Email Fire-and-forget Error]:", err.message)
    );
  }

  const pointsEarned = Math.floor(transaction.amount / 10000);
  const pointsUsed = booking?.discount?.pointsUsed || 0;
  await User.findByIdAndUpdate(transaction.userId, {
    $inc: { loyaltyPoints: pointsEarned - pointsUsed, totalSpent: transaction.amount },
  });
}

async function handleFailedPayment(transaction) {
  const booking = await Booking.findById(transaction.bookingId);
  if (booking && booking.status === "pending") {
    booking.status = "cancelled";
    await booking.save();

    const seatIds = booking.seats.map((s) => s.seatId);
    await Showtime.findByIdAndUpdate(booking.showtimeId, {
      $pull: { bookedSeats: { $in: seatIds } },
    });

    emitSeatUpdate(booking.showtimeId.toString(), {
      type: "SEATS_RELEASED",
      showtimeId: booking.showtimeId.toString(),
      seats: booking.seats.map((s) => ({ _id: s.seatId, code: s.code })),
    });
  }
}

async function processPaymentResult(vnpParams) {
  if (!verifyReturnUrl(vnpParams)) {
    return { isValid: false, rspCode: "97", message: "Chữ ký không hợp lệ" };
  }

  const { vnp_TxnRef: txnRef, vnp_ResponseCode: rspCode, vnp_TransactionNo: transactionNo, vnp_BankCode: bankCode } = vnpParams;
  const vnpAmount = parseInt(vnpParams.vnp_Amount, 10) / 100;

  const transaction = await Transaction.findOne({ vnpayTxnRef: txnRef });
  if (!transaction) {
    return { isValid: true, rspCode: "01", message: "Không tìm thấy giao dịch" };
  }

  if (transaction.status !== "pending") {
    const populated = await findPopulatedTransaction(transaction._id);
    return { isValid: true, rspCode: "02", message: "Giao dịch đã được xử lý", transaction: populated, success: transaction.status === "success" };
  }

  if (vnpAmount !== transaction.amount) {
    return { isValid: true, rspCode: "04", message: "Số tiền không khớp", transaction, success: false };
  }

  const updatedTransaction = await Transaction.findOneAndUpdate(
    { _id: transaction._id, status: "pending" },
    {
      $set: {
        status: rspCode === "00" ? "success" : "failed",
        vnpayTransactionNo: transactionNo,
        vnpayResponseCode: rspCode,
        vnpayBankCode: bankCode,
        paymentDate: rspCode === "00" ? new Date() : null,
        gatewayResponse: vnpParams,
      },
    },
    { returnDocument: "after" }
  );

  if (!updatedTransaction) {
    const existingTx = await findPopulatedTransaction(transaction._id);
    return { isValid: true, rspCode: "02", message: "Giao dịch đã được xử lý", transaction: existingTx, success: existingTx?.status === "success" };
  }

  if (rspCode === "00") {
    await handleSuccessfulPayment(transaction, vnpParams, transactionNo, bankCode);
  } else {
    await handleFailedPayment(transaction);
  }

  const populated = await findPopulatedTransaction(transaction._id);
  return {
    isValid: true,
    rspCode: "00",
    message: rspCode === "00" ? "Thanh toán thành công" : "Thanh toán không thành công",
    transaction: populated,
    success: rspCode === "00",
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
      return res.status(404).json({ message: "Không tìm thấy đơn đặt vé hợp lệ" });
    }

    if (new Date() > booking.expiresAt) {
      return res.status(400).json({ message: "Đơn đặt vé đã hết hạn tạm giữ ghế" });
    }

    const user = await User.findById(req.user.id);
    const ticketTotal = (booking.seats || []).reduce((sum, s) => sum + (s.price || 0), 0);

    const orderCalc = calculateOrderTotal({
      ticketTotal,
      rawConcessions: concessions,
      rawVoucherCode: discount?.voucherCode,
      pointsToUse: discount?.pointsUsed,
      userLoyaltyPoints: user?.loyaltyPoints || 0,
    });

    booking.concessions = orderCalc.concessions;
    booking.discount = orderCalc.discount;
    booking.totalPrice = orderCalc.finalTotal;
    await booking.save();

    if (booking.totalPrice === 0) {
      booking.status = "confirmed";
      await booking.save();

      const transaction = await Transaction.create({
        transactionCode: `TX-${Date.now()}-${uuidv4().slice(0, 4).toUpperCase()}`,
        bookingId: booking._id,
        userId: req.user.id,
        amount: 0,
        paymentMethod: "points",
        status: "success",
        paymentDate: new Date(),
      });

      if (booking.discount?.pointsUsed > 0) {
        await User.findByIdAndUpdate(req.user.id, { $inc: { loyaltyPoints: -booking.discount.pointsUsed } });
      }

      emitSeatUpdate(booking.showtimeId.toString(), {
        type: "SEATS_BOOKED",
        showtimeId: booking.showtimeId.toString(),
        seats: booking.seats.map((s) => ({ _id: s.seatId, code: s.code })),
      });

      sendTicketConfirmationEmail(booking._id).catch((err) =>
        console.error("[Email Fire-and-forget Error]:", err.message)
      );

      return res.status(200).json({
        success: true,
        isFree: true,
        message: "Đặt vé thành công bằng ưu đãi",
        transactionId: transaction._id,
        bookingCode: booking.bookingCode,
      });
    }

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
      return res.status(400).json({ success: false, message: result.message });
    }

    res.status(200).json({
      success: result.success,
      message: result.message,
      responseCode: req.query.vnp_ResponseCode,
      transaction: result.transaction,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
