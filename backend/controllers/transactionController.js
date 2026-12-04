const mongoose = require("mongoose");
const { v4: uuidv4 } = require("uuid");
const Transaction = require("../models/Transaction");
const Booking = require("../models/Booking");
const User = require("../models/User");
require("../models/Movie");
require("../models/Studio");
require("../models/Bioskop");
const { queryTransactionStatus, formatDate, getVnpayResponseMessage } = require("../utils/vnpay");
const { vnStartOfDay, vnEndOfDay } = require("../utils/vnDate");
const {
  confirmBookingAndRewardUser,
  releaseSeatsAndUpdateBooking,
  reverseUserRewardAfterRefund,
} = require("../services/bookingLifecycleService");

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const TRANSACTION_ADMIN_POPULATE = [
  { path: "userId", select: "name email phone membershipTier" },
  { path: "refundedBy", select: "name email" },
  {
    path: "bookingId",
    select: "bookingCode totalPrice status seats concessions discount checkIn expiresAt",
    populate: {
      path: "showtimeId",
      select: "date startTime format",
      populate: [
        { path: "movieId", select: "title" },
        { path: "studioId", select: "name" },
        { path: "bioskopId", select: "name" },
      ],
    },
  },
];

exports.createTransaction = async (req, res) => {
  try {
    const { bookingId, amount, paymentMethod } = req.body;

    const booking = await Booking.findOne({
      _id: bookingId,
      userId: req.user.id,
    });
    if (!booking) {
      return res.status(404).json({ message: "Không tìm thấy thông tin đặt vé" });
    }

    if (booking.status !== "pending") {
      return res.status(400).json({ message: "Đơn đặt vé này đã được xử lý trước đó" });
    }

    if (new Date() > booking.expiresAt) {
      return res.status(400).json({ message: "Đơn đặt vé đã hết hạn tạm giữ ghế" });
    }

    const transaction = await Transaction.create({
      transactionCode: `TX-${Date.now()}-${uuidv4().slice(0, 4).toUpperCase()}`,
      bookingId,
      userId: req.user.id,
      amount: amount ?? booking.totalPrice,
      paymentMethod: paymentMethod || "cash",
      status: "pending",
    });

    res.status(201).json({
      success: true,
      message: "Tạo giao dịch thành công. Vui lòng tiến hành thanh toán.",
      data: transaction,
    });
  } catch (error) {
    res.status(500).json({ message: "Không thể tạo giao dịch", error: error.message });
  }
};

exports.getUserTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.user.id })
      .populate({
        path: "bookingId",
        select: "bookingCode seats totalPrice status concessions discount",
        populate: {
          path: "showtimeId",
          select: "date startTime format",
          populate: [
            { path: "movieId", select: "title poster" },
            { path: "bioskopId", select: "name" },
            { path: "studioId", select: "name" },
          ],
        },
      })
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions,
    });
  } catch (error) {
    res.status(500).json({
      message: "Không thể lấy lịch sử giao dịch",
      error: error.message,
    });
  }
};

exports.getAllTransactions = async (req, res) => {
  try {
    const {
      status,
      paymentMethod,
      search,
      dateFrom,
      dateTo,
      page = 1,
      limit = 15,
    } = req.query;

    const query = {};
    if (status) query.status = status;
    if (paymentMethod) query.paymentMethod = paymentMethod;

    if (dateFrom || dateTo) {
      const range = {};
      if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(dateFrom)) {
        range.$gte = vnStartOfDay(dateFrom);
      }
      if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(dateTo)) {
        range.$lte = vnEndOfDay(dateTo);
      }
      if (Object.keys(range).length > 0) {
        query.createdAt = range;
      }
    }

    if (search && search.trim()) {
      const safe = escapeRegex(search.trim());
      const regex = { $regex: safe, $options: "i" };

      const [matchedUsers, matchedBookings] = await Promise.all([
        User.find({ $or: [{ name: regex }, { email: regex }, { phone: regex }] }).distinct("_id"),
        Booking.find({ bookingCode: regex }).distinct("_id"),
      ]);

      query.$or = [
        { transactionCode: regex },
        { vnpayTxnRef: regex },
        { vnpayTransactionNo: regex },
        { vnpayBankCode: regex },
        ...(matchedUsers.length > 0 ? [{ userId: { $in: matchedUsers } }] : []),
        ...(matchedBookings.length > 0 ? [{ bookingId: { $in: matchedBookings } }] : []),
      ];
    }

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const limitNumber = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
    const skip = (pageNumber - 1) * limitNumber;

    const summaryQuery = { ...query };
    delete summaryQuery.status;

    const [transactions, totalItems, summaryRows] = await Promise.all([
      Transaction.find(query)
        .populate(TRANSACTION_ADMIN_POPULATE)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber),
      Transaction.countDocuments(query),
      Transaction.aggregate([
        { $match: summaryQuery },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            totalAmount: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    const summary = {
      totalAll: 0,
      totalSuccessAmount: 0,
      success: 0,
      pending: 0,
      failed: 0,
      expired: 0,
      refunded: 0,
    };

    for (const row of summaryRows) {
      summary.totalAll += row.count;
      if (row._id && summary[row._id] !== undefined) {
        summary[row._id] = row.count;
      }
      if (row._id === "success") {
        summary.totalSuccessAmount = row.totalAmount || 0;
      }
    }

    res.status(200).json({
      success: true,
      data: transactions,
      page: pageNumber,
      limit: limitNumber,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limitNumber)),
      summary,
    });
  } catch (error) {
    res.status(500).json({
      message: "Không thể lấy dữ liệu giao dịch",
      error: error.message,
    });
  }
};

exports.getTransactionById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: "ID giao dịch không hợp lệ" });
    }

    const transaction = await Transaction.findById(req.params.id).populate(TRANSACTION_ADMIN_POPULATE);

    if (!transaction) {
      return res.status(404).json({ message: "Không tìm thấy giao dịch" });
    }

    const ownerId = transaction.userId?._id?.toString() || transaction.userId?.toString();
    if (ownerId !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ message: "Bạn không có quyền truy cập vào giao dịch này" });
    }

    res.status(200).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    res.status(500).json({ message: "Đã xảy ra lỗi máy chủ", error: error.message });
  }
};

exports.updateTransactionStatus = async (req, res) => {
  try {
    const { status, note } = req.body;
    const transactionId = req.params.id;

    if (!mongoose.Types.ObjectId.isValid(transactionId)) {
      return res.status(400).json({ message: "ID giao dịch không hợp lệ" });
    }

    const validStatuses = ["pending", "success", "failed", "expired", "refunded"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Trạng thái cập nhật không hợp lệ" });
    }

    const existing = await Transaction.findById(transactionId);
    if (!existing) {
      return res.status(404).json({ message: "Không tìm thấy giao dịch" });
    }

    const previousStatus = existing.status;
    if (previousStatus === status) {
      return res.status(400).json({ message: `Giao dịch đang ở trạng thái "${status}"` });
    }

    const allowedTransitions = {
      pending: ["success", "failed", "expired"],
      success: ["refunded", "failed"],
      failed: ["success"],
      expired: ["success"],
      refunded: [],
    };

    if (!(allowedTransitions[previousStatus] || []).includes(status)) {
      return res.status(400).json({
        message: `Không cho phép chuyển giao dịch từ "${previousStatus}" sang "${status}".`,
      });
    }

    const booking = await Booking.findById(existing.bookingId);
    if (previousStatus === "success" && (status === "refunded" || status === "failed") && booking?.checkIn?.isDone) {
      return res.status(400).json({
        message: "Vé của giao dịch này đã được soát vào rạp (Check-in). Không thể hoàn tiền/hủy.",
      });
    }

    const updateSet = {
      status,
      adminNote: note?.trim() || existing.adminNote || `Admin chuyển từ ${previousStatus} sang ${status}`,
    };

    if (status === "success") {
      updateSet.paymentDate = existing.paymentDate || new Date();
    } else if (status === "refunded") {
      updateSet.refundedAt = new Date();
      updateSet.refundedBy = req.user.id;
    }

    const updatedTx = await Transaction.findOneAndUpdate(
      { _id: transactionId, status: previousStatus },
      { $set: updateSet },
      { returnDocument: "after" }
    );

    if (!updatedTx) {
      return res.status(409).json({
        message: "Trạng thái giao dịch vừa bị thay đổi bởi một thao tác khác. Vui lòng tải lại dữ liệu.",
      });
    }

    if (status === "success") {
      await confirmBookingAndRewardUser({
        bookingId: updatedTx.bookingId,
        userId: updatedTx.userId,
        amount: updatedTx.amount,
      });
    } else if (previousStatus === "success" && (status === "refunded" || status === "failed")) {
      if (booking && ["pending", "confirmed", "overbooked"].includes(booking.status)) {
        await releaseSeatsAndUpdateBooking(booking, {
          targetStatus: "cancelled",
          cancelReason: updateSet.adminNote,
        });
      }
      await reverseUserRewardAfterRefund({
        booking,
        userId: updatedTx.userId,
        amount: updatedTx.amount,
      });
    } else if (previousStatus === "pending" && (status === "failed" || status === "expired")) {
      if (booking && booking.status === "pending") {
        await releaseSeatsAndUpdateBooking(booking, {
          targetStatus: status === "expired" ? "expired" : "cancelled",
          cancelReason: updateSet.adminNote,
        });
      }
    }

    const populated = await Transaction.findById(updatedTx._id).populate(TRANSACTION_ADMIN_POPULATE);

    res.status(200).json({
      success: true,
      message: `Đã cập nhật trạng thái giao dịch từ "${previousStatus}" sang "${status}".`,
      data: populated,
    });
  } catch (error) {
    res.status(500).json({
      message: "Không thể cập nhật trạng thái giao dịch",
      error: error.message,
    });
  }
};

exports.queryVnpayTransaction = async (req, res) => {
  try {
    const transactionId = req.params.id;
    if (!mongoose.Types.ObjectId.isValid(transactionId)) {
      return res.status(400).json({ message: "ID giao dịch không hợp lệ" });
    }

    const transaction = await Transaction.findById(transactionId).populate("bookingId", "bookingCode status");
    if (!transaction) {
      return res.status(404).json({ message: "Không tìm thấy giao dịch" });
    }

    if (transaction.paymentMethod !== "vnpay" || !transaction.vnpayTxnRef) {
      return res.status(400).json({ message: "Chỉ hỗ trợ đối soát QueryDR cho giao dịch VNPay có vnpayTxnRef" });
    }

    const forwarded = req.headers["x-forwarded-for"];
    let ipAddr = forwarded ? forwarded.split(",")[0].trim() : req.socket?.remoteAddress || "127.0.0.1";
    if (ipAddr === "::1") ipAddr = "127.0.0.1";
    if (ipAddr.startsWith("::ffff:")) ipAddr = ipAddr.slice(7);

    let vnpayData;
    try {
      vnpayData = await queryTransactionStatus({
        txnRef: transaction.vnpayTxnRef,
        transactionDate: transaction.vnpayPayDate || formatDate(transaction.createdAt),
        orderInfo: `Doi soat giao dich ${transaction.vnpayTxnRef}`,
        ipAddr,
      });
    } catch (apiError) {
      return res.status(502).json({
        success: false,
        sandboxBlocked: true,
        message: `Không thể kết nối máy chủ VNPay QueryDR (${apiError.message}). Trên môi trường Localhost/Sandbox, VNPay có thể từ chối IP chưa whitelist — bạn vẫn có thể đối soát và cập nhật thủ công.`,
      });
    }

    const mergedGateway = {
      ...(typeof transaction.gatewayResponse === "object" && transaction.gatewayResponse !== null
        ? transaction.gatewayResponse
        : {}),
      lastQueryDr: {
        queriedAt: new Date().toISOString(),
        data: vnpayData,
      },
    };
    await Transaction.findByIdAndUpdate(transaction._id, { $set: { gatewayResponse: mergedGateway } });

    const queryRspCode = String(vnpayData?.vnp_ResponseCode || "");
    const txnStatus = String(vnpayData?.vnp_TransactionStatus || "");
    let synced = false;
    let syncMessage = "";

    if (queryRspCode === "00" && transaction.status === "pending") {
      if (txnStatus === "00") {
        const vnpAmount = Number(vnpayData.vnp_Amount) / 100;
        if (!Number.isFinite(vnpAmount) || vnpAmount === transaction.amount) {
          const locked = await Transaction.findOneAndUpdate(
            { _id: transaction._id, status: "pending" },
            {
              $set: {
                status: "success",
                vnpayTransactionNo: vnpayData.vnp_TransactionNo || transaction.vnpayTransactionNo,
                vnpayResponseCode: "00",
                vnpayBankCode: vnpayData.vnp_BankCode || transaction.vnpayBankCode,
                vnpayPayDate: vnpayData.vnp_PayDate || transaction.vnpayPayDate,
                paymentDate: new Date(),
                adminNote: "Tự động đồng bộ thành công từ VNPay QueryDR",
              },
            },
            { returnDocument: "after" }
          );
          if (locked) {
            await confirmBookingAndRewardUser({
              bookingId: transaction.bookingId?._id || transaction.bookingId,
              userId: transaction.userId,
              amount: transaction.amount,
            });
            synced = true;
            syncMessage = "VNPay xác nhận giao dịch ĐÃ THANH TOÁN (00). Hệ thống đã tự động xác nhận vé và tích điểm!";
          }
        }
      } else if (["01", "02"].includes(txnStatus)) {
        if (txnStatus === "02") {
          const locked = await Transaction.findOneAndUpdate(
            { _id: transaction._id, status: "pending" },
            {
              $set: {
                status: "failed",
                vnpayTransactionNo: vnpayData.vnp_TransactionNo || transaction.vnpayTransactionNo,
                vnpayResponseCode: vnpayData.vnp_TransactionStatus,
                adminNote: "Tự động đánh dấu thất bại từ VNPay QueryDR",
              },
            },
            { returnDocument: "after" }
          );
          if (locked) {
            const booking = await Booking.findById(transaction.bookingId?._id || transaction.bookingId);
            if (booking && booking.status === "pending") {
              await releaseSeatsAndUpdateBooking(booking, {
                targetStatus: "cancelled",
                cancelReason: "VNPay QueryDR xác nhận giao dịch thất bại",
              });
            }
            synced = true;
            syncMessage = "VNPay xác nhận giao dịch THẤT BẠI (TransactionStatus=02). Hệ thống đã hủy vé & giải phóng ghế.";
          }
        } else {
          syncMessage = "Giao dịch trên VNPay vẫn chưa hoàn tất thanh toán (TransactionStatus=01).";
        }
      }
    } else if (queryRspCode && queryRspCode !== "00") {
      syncMessage = `VNPay QueryDR phản hồi mã ${queryRspCode}: ${vnpayData?.vnp_Message || getVnpayResponseMessage(queryRspCode)}`;
    } else {
      syncMessage = `Đã truy vấn VNPay thành công (RspCode=${queryRspCode || "N/A"}, TxnStatus=${txnStatus || "N/A"}).`;
    }

    const populated = await Transaction.findById(transaction._id).populate(TRANSACTION_ADMIN_POPULATE);

    res.status(200).json({
      success: true,
      synced,
      message: syncMessage,
      vnpayData,
      data: populated,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Lỗi khi đối soát giao dịch VNPay",
      error: error.message,
    });
  }
};
