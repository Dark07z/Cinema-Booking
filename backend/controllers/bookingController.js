const Booking = require("../models/Booking");
const Showtime = require("../models/Showtime");
const Seat = require("../models/Seat");
const generateBookingCode = require("../utils/generateBookingCode");
const { emitSeatUpdate } = require("../socket");

const MAX_SEATS_PER_BOOKING = 8;
const DEFAULT_HOLD_MINUTES = 7;

const BOOKING_POPULATE = [
  { path: "userId", select: "name email phone" },
  {
    path: "showtimeId",
    populate: [
      { path: "movieId", select: "title poster duration ageRating" },
      { path: "studioId", select: "name screenType studioCode" },
      { path: "bioskopId", select: "name address" },
    ],
  },
];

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

const getBookings = async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    const query = status ? { status } : {};
    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);
    const skip = (pageNumber - 1) * limitNumber;

    const [bookings, totalItems] = await Promise.all([
      Booking.find(query)
        .populate(BOOKING_POPULATE)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNumber),
      Booking.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: bookings,
      page: pageNumber,
      limit: limitNumber,
      totalItems,
      totalPages: Math.ceil(totalItems / limitNumber),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getBookingById = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate(BOOKING_POPULATE);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Không tìm thấy thông tin đặt vé" });
    }

    const ownerId = booking.userId?._id?.toString() || booking.userId?.toString();
    const isOwner = ownerId === req.user.id;
    const isPrivileged = req.user.role === "admin" || req.user.role === "staff";
    if (!isOwner && !isPrivileged) {
      return res.status(403).json({ success: false, message: "Bạn không có quyền xem đơn đặt vé này" });
    }

    res.status(200).json({ success: true, data: booking });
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
        oldSeatIds.push(...oldBooking.seats.map((s) => s.seatId));
        oldSeats.push(...oldBooking.seats.map((s) => ({ _id: s.seatId, code: s.code })));
      }
      await Promise.all([
        Booking.updateMany({ _id: { $in: oldBookingIds } }, { $set: { status: "cancelled" } }),
        Showtime.findByIdAndUpdate(showtimeId, { $pull: { bookedSeats: { $in: oldSeatIds } } }),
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

    res.status(200).json({
      success: true,
      message: "Hủy đặt vé thành công, ghế đã được giải phóng",
      data: booking,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteBooking = async (req, res) => {
  try {
    const booking = await Booking.findByIdAndDelete(req.params.id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Không tìm thấy thông tin đặt vé" });
    }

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

module.exports = {
  getBookings,
  getBookingById,
  getBookingByCode,
  createBooking,
  cancelBooking,
  deleteBooking,
  confirmCheckIn,
};
