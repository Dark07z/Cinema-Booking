const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Showtime = require("../models/Showtime");
const Seat = require("../models/Seat");
const User = require("../models/User");
const Movie = require("../models/Movie");
const Transaction = require("../models/Transaction");
require("../models/Studio");
require("../models/Bioskop");
const generateBookingCode = require("../utils/generateBookingCode");
const { emitSeatUpdate } = require("../socket");
const { vnStartOfDay, vnEndOfDay } = require("../utils/vnDate");
const {
  expirePendingTransactions,
  releaseSeatsAndUpdateBooking,
  reverseUserRewardAfterRefund,
} = require("../services/bookingLifecycleService");
const { sendTicketConfirmationEmail } = require("../services/emailService");

const MAX_SEATS_PER_BOOKING = 8;
const DEFAULT_HOLD_MINUTES = 7;

const BOOKING_POPULATE = [
  { path: "userId", select: "name email phone membershipTier" },
  { path: "checkIn.staffId", select: "name email" },
  {
    path: "showtimeId",
    populate: [
      { path: "movieId", select: "title poster duration ageRating" },
      { path: "studioId", select: "name screenType studioCode" },
      { path: "bioskopId", select: "name address" },
    ],
  },
];

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isPastShowtime(date, startTime) {
  const showtimeDate = new Date(date);
  if (startTime) {
    const [hours, minutes] = startTime.split(":").map(Number);
    if (!isNaN(hours) && !isNaN(minutes)) {
      showtimeDate.setHours(hours, minutes, 0, 0);
    }
  }
  return showtimeDate < new Date();
}

function calculateSeatDetails(seatDocs, showtime) {
  return seatDocs.map((seat) => ({
    seatId: seat._id,
    code: seat.code,
    seatType: seat.seatType,
    price: Math.round(
      showtime.basePrice * showtime.dayMultiplier * seat.priceMultiplier
    ),
  }));
}

function pickPrimaryTransaction(txList = []) {
  if (!txList.length) return null;
  return (
    txList.find((t) => t.status === "success") ||
    txList.find((t) => t.status === "refunded") ||
    txList.find((t) => t.status === "pending") ||
    txList[0]
  );
}

const getBookings = async (req, res) => {
  try {
    const {
      status,
      checkInStatus,
      bioskopId,
      dateFrom,
      dateTo,
      search,
      page = 1,
      limit = 15,
    } = req.query;

    const query = {};
    if (status) query.status = status;

    if (checkInStatus === "checked_in") {
      query["checkIn.isDone"] = true;
    } else if (checkInStatus === "not_checked_in") {
      query["checkIn.isDone"] = { $ne: true };
    }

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

    if (bioskopId && bioskopId !== "all" && mongoose.Types.ObjectId.isValid(bioskopId)) {
      const showtimeIds = await Showtime.find({ bioskopId }).distinct("_id");
      query.showtimeId = { $in: showtimeIds };
    }

    if (search && search.trim()) {
      const safe = escapeRegex(search.trim());
      const regex = { $regex: safe, $options: "i" };

      const [matchedUsers, matchedMovies] = await Promise.all([
        User.find({ $or: [{ name: regex }, { email: regex }, { phone: regex }] }).distinct("_id"),
        Movie.find({ $or: [{ title: regex }, { originalTitle: regex }] }).distinct("_id"),
      ]);

      let matchedShowtimeIds = [];
      if (matchedMovies.length > 0) {
        const showtimeFilter = { movieId: { $in: matchedMovies } };
        if (query.showtimeId?.$in) {
          showtimeFilter._id = { $in: query.showtimeId.$in };
        }
        matchedShowtimeIds = await Showtime.find(showtimeFilter).distinct("_id");
      }

      query.$or = [
        { bookingCode: regex },
        ...(matchedUsers.length > 0 ? [{ userId: { $in: matchedUsers } }] : []),
        ...(matchedShowtimeIds.length > 0 ? [{ showtimeId: { $in: matchedShowtimeIds } }] : []),
      ];
    }

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const limitNumber = Math.min(100, Math.max(1, parseInt(limit, 10) || 15));
    const skip = (pageNumber - 1) * limitNumber;

    const [bookings, totalItems, statusCounts, checkedInCount] = await Promise.all([
      Booking.find(query)
        .populate(BOOKING_POPULATE)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber),
      Booking.countDocuments(query),
      Booking.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Booking.countDocuments({ status: "confirmed", "checkIn.isDone": true }),
    ]);

    const bookingIds = bookings.map((b) => b._id);
    const transactions = bookingIds.length
      ? await Transaction.find({ bookingId: { $in: bookingIds } })
          .select("bookingId transactionCode status paymentMethod amount vnpayTxnRef vnpayTransactionNo vnpayBankCode vnpayResponseCode paymentDate createdAt")
          .sort({ createdAt: -1 })
          .lean()
      : [];

    const txByBookingMap = new Map();
    for (const tx of transactions) {
      const key = String(tx.bookingId);
      if (!txByBookingMap.has(key)) txByBookingMap.set(key, []);
      txByBookingMap.get(key).push(tx);
    }

    const enrichedBookings = bookings.map((b) => {
      const obj = b.toObject();
      const txList = txByBookingMap.get(String(b._id)) || [];
      obj.latestTransaction = pickPrimaryTransaction(txList);
      obj.transactionCount = txList.length;
      return obj;
    });

    const summary = {
      total: 0,
      confirmed: 0,
      pending: 0,
      cancelled: 0,
      expired: 0,
      overbooked: 0,
      checkedIn: checkedInCount,
    };
    for (const row of statusCounts) {
      summary.total += row.count;
      if (row._id && summary[row._id] !== undefined) {
        summary[row._id] = row.count;
      }
    }

    res.status(200).json({
      success: true,
      data: enrichedBookings,
      page: pageNumber,
      limit: limitNumber,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limitNumber)),
      summary,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getBookingById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "ID đơn đặt vé không hợp lệ" });
    }

    const booking = await Booking.findById(req.params.id).populate(BOOKING_POPULATE);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Không tìm thấy thông tin đặt vé" });
    }

    const ownerId = booking.userId?._id?.toString() || booking.userId?.toString();
    const isAllowed =
      ownerId === req.user.id ||
      req.user.role === "admin" ||
      req.user.role === "staff";
    if (!isAllowed) {
      return res.status(403).json({ success: false, message: "Bạn không có quyền xem đơn đặt vé này" });
    }

    const txList = await Transaction.find({ bookingId: booking._id })
      .sort({ createdAt: -1 })
      .lean();

    const data = booking.toObject();
    data.latestTransaction = pickPrimaryTransaction(txList);
    data.transactions = txList;

    res.status(200).json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getBookingByCode = async (req, res) => {
  try {
    const bookingCode =
      typeof req.params.code === "string" ? req.params.code.trim().toUpperCase() : "";
    const booking = await Booking.findOne({ bookingCode }).populate(BOOKING_POPULATE);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt vé với mã này" });
    }

    res.status(200).json({ success: true, data: booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const createBooking = async (req, res) => {
  try {
    const userId = req.user.id;
    const { showtimeId, seats } = req.body;

    if (!showtimeId || !Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({ success: false, message: "showtimeId và danh sách seats là bắt buộc" });
    }

    const uniqueSeats = [...new Set(seats)];
    if (uniqueSeats.length !== seats.length) {
      return res.status(400).json({ success: false, message: "Có ghế bị trùng lặp trong yêu cầu" });
    }

    if (uniqueSeats.length > MAX_SEATS_PER_BOOKING) {
      return res.status(400).json({
        success: false,
        message: `Bạn chỉ có thể đặt tối đa ${MAX_SEATS_PER_BOOKING} ghế trong một lần đặt vé`,
      });
    }

    const showtime = await Showtime.findById(showtimeId);
    if (!showtime || !showtime.isActive) {
      return res.status(404).json({ success: false, message: "Suất chiếu không tồn tại hoặc đã ngừng hoạt động" });
    }

    if (isPastShowtime(showtime.date, showtime.startTime)) {
      return res.status(400).json({
        success: false,
        message: "Suất chiếu này đã bắt đầu hoặc đã qua giờ chiếu",
      });
    }

    const seatDocs = await Seat.find({
      studioId: showtime.studioId,
      code: { $in: uniqueSeats },
      isActive: true,
    });

    if (seatDocs.length !== uniqueSeats.length) {
      const validCodes = seatDocs.map((s) => s.code);
      const invalidSeats = uniqueSeats.filter((code) => !validCodes.includes(code));
      return res.status(400).json({
        success: false,
        message: "Ghế không hợp lệ hoặc đang bảo trì",
        invalidSeats,
      });
    }

    const seatIds = seatDocs.map((s) => s._id);

    const existingUserPending = await Booking.find({
      userId,
      showtimeId,
      status: "pending",
      expiresAt: { $gt: new Date() },
    });

    if (existingUserPending.length > 0) {
      const oldSeatIds = [];
      const oldBookingIds = [];
      const oldSeats = [];
      for (const oldBooking of existingUserPending) {
        oldBookingIds.push(oldBooking._id);
        for (const s of oldBooking.seats) {
          oldSeatIds.push(s.seatId);
          oldSeats.push({ _id: s.seatId, code: s.code });
        }
      }
      await Promise.all([
        Booking.updateMany(
          { _id: { $in: oldBookingIds } },
          {
            $set: {
              status: "cancelled",
              cancelledAt: new Date(),
              cancelReason: "Khách thay đổi lựa chọn ghế trên cùng suất chiếu",
            },
          }
        ),
        Showtime.findByIdAndUpdate(showtimeId, { $pull: { bookedSeats: { $in: oldSeatIds } } }),
        expirePendingTransactions(oldBookingIds, {
          status: "expired",
          note: "Khách tạo đơn giữ ghế mới cho cùng suất chiếu",
        }),
      ]);

      emitSeatUpdate(showtimeId, {
        type: "SEATS_RELEASED",
        showtimeId,
        seats: oldSeats,
      });
    }

    const updatedShowtime = await Showtime.findOneAndUpdate(
      { _id: showtimeId, bookedSeats: { $nin: seatIds } },
      { $push: { bookedSeats: { $each: seatIds } } },
      { returnDocument: "after" }
    );

    if (!updatedShowtime) {
      const currentShowtime = await Showtime.findById(showtimeId);
      const currentBooked = currentShowtime?.bookedSeats || [];
      const conflictSeats = seatDocs
        .filter((s) => currentBooked.some((b) => b.equals(s._id)))
        .map((s) => s.code);

      return res.status(409).json({
        success: false,
        message: "Một hoặc nhiều ghế đã được người khác đặt trước đó",
        conflictSeats,
      });
    }

    const seatDetails = calculateSeatDetails(seatDocs, showtime);
    const totalPrice = seatDetails.reduce((sum, s) => sum + s.price, 0);
    const holdMinutes = parseInt(process.env.SEAT_HOLD_MINUTES, 10) || DEFAULT_HOLD_MINUTES;

    const booking = await Booking.create({
      bookingCode: generateBookingCode(),
      userId,
      showtimeId,
      seats: seatDetails,
      totalPrice,
      status: "pending",
      expiresAt: new Date(Date.now() + holdMinutes * 60 * 1000),
    });

    emitSeatUpdate(showtimeId, {
      type: "SEATS_LOCKED",
      showtimeId,
      seats: seatDocs.map((s) => ({ _id: s._id, code: s.code })),
      userId,
      expiresAt: booking.expiresAt,
    });

    res.status(201).json({
      success: true,
      message: `Đặt vé thành công! Bạn có ${holdMinutes} phút để thanh toán.`,
      data: booking,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const cancelBooking = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "ID đơn đặt vé không hợp lệ" });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Không tìm thấy thông tin đặt vé" });
    }

    const isOwner = booking.userId.toString() === req.user.id;
    const isAdmin = req.user.role === "admin";
    if (!isOwner && !isAdmin) {
      return res.status(403).json({ success: false, message: "Bạn không có quyền hủy đơn đặt vé này" });
    }

    if (booking.status !== "pending") {
      return res.status(400).json({
        success: false,
        message: `Không thể hủy đơn đặt vé ở trạng thái "${booking.status}"`,
      });
    }

    await releaseSeatsAndUpdateBooking(booking, {
      targetStatus: "cancelled",
      cancelReason: isAdmin ? "Admin hủy đơn đang giữ chỗ" : "Khách hàng hủy giữ chỗ",
    });

    await expirePendingTransactions(booking._id, {
      status: "expired",
      note: "Đơn đặt vé bị hủy trước khi hoàn tất thanh toán",
    });

    res.status(200).json({
      success: true,
      message: "Hủy đặt vé thành công, ghế đã được giải phóng",
      data: booking,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const adminCancelBooking = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "ID đơn đặt vé không hợp lệ" });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Không tìm thấy thông tin đặt vé" });
    }

    if (["cancelled", "expired"].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: `Đơn đặt vé đã ở trạng thái "${booking.status}", không cần hủy thêm.`,
      });
    }

    if (booking.checkIn?.isDone) {
      return res.status(400).json({
        success: false,
        message: "Vé đã được soát vào phòng chiếu (Check-in). Không thể hủy hoặc hoàn tiền.",
      });
    }

    const reason =
      (typeof req.body?.reason === "string" && req.body.reason.trim()) ||
      "Quản trị viên hủy đơn & hoàn vé";

    const wasPaidStatus = booking.status === "confirmed" || booking.status === "overbooked";
    const originalStatus = booking.status;

    if (wasPaidStatus) {
      const successTxs = await Transaction.find({
        bookingId: booking._id,
        status: "success",
      });

      const refundedAmount = successTxs.reduce((sum, tx) => sum + (tx.amount || 0), 0);

      if (successTxs.length > 0) {
        await Transaction.updateMany(
          { bookingId: booking._id, status: "success" },
          {
            $set: {
              status: "refunded",
              refundedAt: new Date(),
              refundedBy: req.user.id,
              adminNote: reason,
            },
          }
        );
      }

      await releaseSeatsAndUpdateBooking(booking, {
        targetStatus: "cancelled",
        cancelReason: reason,
      });

      await reverseUserRewardAfterRefund({
        booking,
        userId: booking.userId,
        amount: refundedAmount,
      });

      await expirePendingTransactions(booking._id, {
        status: "expired",
        note: reason,
      });
    } else {
      await releaseSeatsAndUpdateBooking(booking, {
        targetStatus: "cancelled",
        cancelReason: reason,
      });

      await expirePendingTransactions(booking._id, {
        status: "expired",
        note: reason,
      });
    }

    const populated = await Booking.findById(booking._id).populate(BOOKING_POPULATE);

    res.status(200).json({
      success: true,
      message:
        originalStatus === "overbooked"
          ? "Đã hủy đơn trùng ghế (overbooked), chuyển giao dịch sang hoàn tiền & hoàn tác điểm."
          : wasPaidStatus
          ? "Đã hủy vé đã thanh toán, giải phóng ghế, đánh dấu hoàn tiền & hoàn tác điểm."
          : "Đã hủy đơn giữ chỗ và giải phóng ghế.",
      data: populated,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteBooking = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "ID đơn đặt vé không hợp lệ" });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Không tìm thấy thông tin đặt vé" });
    }

    if (booking.status === "confirmed") {
      return res.status(400).json({
        success: false,
        message:
          "Không thể xóa cứng đơn vé đã thanh toán (confirmed). Vui lòng dùng chức năng Hủy & Hoàn vé trước.",
      });
    }

    const financialTx = await Transaction.exists({
      bookingId: booking._id,
      status: { $in: ["success", "refunded"] },
    });
    if (financialTx) {
      return res.status(400).json({
        success: false,
        message:
          "Đơn đặt vé có giao dịch tài chính (success/refunded), không thể xóa để bảo toàn lịch sử đối soát.",
      });
    }

    if (booking.status === "pending") {
      const seatIds = (booking.seats || []).map((s) => s.seatId).filter(Boolean);
      if (seatIds.length > 0) {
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

    await Transaction.deleteMany({ bookingId: booking._id, status: { $nin: ["success", "refunded"] } });
    await Booking.findByIdAndDelete(booking._id);

    res.status(200).json({ success: true, message: "Xóa thông tin đặt vé thành công" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const confirmCheckIn = async (req, res) => {
  try {
    const { code, bookingId } = req.body;
    if (!code && !bookingId) {
      return res.status(400).json({ success: false, message: "Vui lòng cung cấp mã vé hoặc ID đặt vé" });
    }

    const query = code ? { bookingCode: code.trim().toUpperCase() } : { _id: bookingId };
    const booking = await Booking.findOne(query).populate(BOOKING_POPULATE);

    if (!booking) {
      return res.status(404).json({ success: false, message: "Không tìm thấy đơn đặt vé với mã này" });
    }

    if (booking.status !== "confirmed") {
      return res.status(400).json({
        success: false,
        message: `Vé không hợp lệ để vào rạp! Trạng thái đơn vé: [${booking.status.toUpperCase()}]`,
        data: booking,
      });
    }

    if (booking.checkIn?.isDone) {
      const formattedTime = new Date(booking.checkIn.time).toLocaleTimeString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      });
      const formattedDate = new Date(booking.checkIn.time).toLocaleDateString("vi-VN");

      return res.status(409).json({
        success: false,
        message: `CẢNH BÁO: VÉ ĐÃ ĐƯỢC CHECK-IN LÚC ${formattedTime} NGÀY ${formattedDate}! Không cho phép vào rạp nhiều lần.`,
        alreadyCheckedIn: true,
        data: booking,
      });
    }

    booking.checkIn = {
      isDone: true,
      time: new Date(),
      staffId: req.user.id,
    };
    await booking.save();

    res.status(200).json({
      success: true,
      message: "Check-in thành công! Vé hợp lệ, mời khách vào phòng chiếu.",
      data: booking,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const sendTicketEmail = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: "ID đơn đặt vé không hợp lệ" });
    }

    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Không tìm thấy thông tin đặt vé" });
    }

    const ownerId = booking.userId?._id?.toString() || booking.userId?.toString();
    if (ownerId !== req.user.id && req.user.role !== "admin") {
      return res.status(403).json({ success: false, message: "Bạn không có quyền gửi email cho đơn đặt vé này" });
    }

    if (booking.status !== "confirmed") {
      return res.status(400).json({ success: false, message: "Chỉ có thể gửi email cho vé đã thanh toán" });
    }

    const result = await sendTicketConfirmationEmail(booking._id);
    if (!result.success) {
      return res.status(500).json({
        success: false,
        message: result.message || result.error || "Không thể gửi email vé lúc này",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Đã gửi vé điện tử qua email của bạn!",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getBookings,
  getBookingById,
  getBookingByCode,
  createBooking,
  cancelBooking,
  adminCancelBooking,
  deleteBooking,
  confirmCheckIn,
  sendTicketEmail,
};
