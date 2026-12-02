const Transaction = require("../models/Transaction");
const Booking = require("../models/Booking");
const Showtime = require("../models/Showtime");
const User = require("../models/User");
const { emitSeatUpdate } = require("../socket");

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
      return res
        .status(400)
        .json({ message: "Đơn đặt vé này đã được xử lý trước đó" });
    }

    if (new Date() > booking.expiresAt) {
      return res.status(400).json({ message: "Đơn đặt vé đã hết hạn tạm giữ ghế" });
    }

    const transaction = await Transaction.create({
      transactionCode: `TX-${Date.now()}`,
      bookingId,
      userId: req.user.id,
      amount: amount || booking.totalPrice,
      paymentMethod: paymentMethod || "cash",
      status: "pending",
    });

    res.status(201).json({
      success: true,
      message: "Tạo giao dịch thành công. Vui lòng tiến hành thanh toán.",
      data: transaction,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Không thể tạo giao dịch", error: error.message });
  }
};

exports.getUserTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find({ userId: req.user.id })
      .populate({
        path: "bookingId",
        select: "bookingCode seats totalPrice status",
        populate: {
          path: "showtimeId",
          select: "date startTime",
          populate: { path: "movieId", select: "title" },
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
    const { status, paymentMethod, page = 1, limit = 20 } = req.query;

    let query = {};
    if (status) query.status = status;
    if (paymentMethod) query.paymentMethod = paymentMethod;

    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);
    const skip = (pageNumber - 1) * limitNumber;

    const [transactions, totalItems] = await Promise.all([
      Transaction.find(query)
        .populate("userId", "name email phone")
        .populate("bookingId", "bookingCode totalPrice status")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber),
      Transaction.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: transactions,
      page: pageNumber,
      limit: limitNumber,
      totalItems,
      totalPages: Math.ceil(totalItems / limitNumber),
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
    const transaction = await Transaction.findById(req.params.id)
      .populate("bookingId")
      .populate("userId", "name email phone");

    if (!transaction) {
      return res.status(404).json({ message: "Không tìm thấy giao dịch" });
    }

    if (
      transaction.userId?._id?.toString() !== req.user.id &&
      req.user.role !== "admin"
    ) {
      return res
        .status(403)
        .json({ message: "Bạn không có quyền truy cập vào giao dịch này" });
    }

    res.status(200).json({
      success: true,
      data: transaction,
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Đã xảy ra lỗi máy chủ", error: error.message });
  }
};

exports.updateTransactionStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const transactionId = req.params.id;

    const validStatuses = [
      "pending",
      "success",
      "failed",
      "expired",
      "refunded",
    ];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Trạng thái cập nhật không hợp lệ" });
    }

    const transaction = await Transaction.findById(transactionId);
    if (!transaction) {
      return res.status(404).json({ message: "Không tìm thấy giao dịch" });
    }

    const previousStatus = transaction.status;
    transaction.status = status;

    if (status === "success") {
      transaction.paymentDate = Date.now();
    }

    await transaction.save();

    if (status === "success" && previousStatus !== "success") {
      await Booking.findByIdAndUpdate(transaction.bookingId, {
        status: "confirmed",
      });

      const pointsEarned = Math.floor(transaction.amount / 10000);
      await User.findByIdAndUpdate(transaction.userId, {
        $inc: {
          loyaltyPoints: pointsEarned,
          totalSpent: transaction.amount,
        },
      });
    } else if (
      status === "failed" ||
      status === "refunded" ||
      status === "expired"
    ) {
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

    res.status(200).json({
      success: true,
      message: `Trạng thái giao dịch đã được cập nhật thành "${status}"`,
      data: transaction,
    });
  } catch (error) {
    res.status(500).json({
      message: "Không thể cập nhật trạng thái giao dịch",
      error: error.message,
    });
  }
};
