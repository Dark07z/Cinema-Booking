const Seat = require("../models/Seat");
const Studio = require("../models/Studio");
const Showtime = require("../models/Showtime");
const Booking = require("../models/Booking");
const { createBooking } = require("./bookingController");
const { emitSeatUpdate } = require("../socket");

exports.getAllSeats = async (req, res) => {
  try {
    const seats = await Seat.find().populate("studioId");

    res.status(200).json(seats);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getSeatById = async (req, res) => {
  try {
    const seat = await Seat.findById(req.params.id).populate("studioId");

    if (!seat) {
      return res.status(404).json({
        message: "Không tìm thấy ghế",
      });
    }

    res.status(200).json(seat);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.getSeatsByStudio = async (req, res) => {
  try {
    const filter = { studioId: req.params.studioId };
    if (req.query.includeInactive !== "true") {
      filter.isActive = true;
    }

    const seats = await Seat.find(filter).sort({ row: 1, number: 1 });

    const seatMap = {};
    seats.forEach((seat) => {
      if (!seatMap[seat.row]) {
        seatMap[seat.row] = [];
      }
      seatMap[seat.row].push(seat);
    });

    res.status(200).json({
      success: true,
      count: seats.length,
      data: seats,
      seatMap,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.createSeat = async (req, res) => {
  try {
    const seat = await Seat.create(req.body);

    res.status(201).json(seat);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.generateSeats = async (req, res) => {
  try {
    const { studioId } = req.body;

    if (!studioId) {
      return res.status(400).json({
        message: "studioId là bắt buộc",
      });
    }

    const studio = await Studio.findById(studioId);
    if (!studio) {
      return res.status(404).json({ message: "Không tìm thấy phòng chiếu" });
    }

    const existingSeats = await Seat.countDocuments({ studioId });
    if (existingSeats > 0) {
      return res.status(409).json({
        message: `Phòng chiếu đã có ${existingSeats} ghế. Hãy xóa ghế cũ trước khi tạo mới.`,
      });
    }

    const seatConfig = [
      { row: "A", type: "standard", multiplier: 1.0 },
      { row: "B", type: "standard", multiplier: 1.0 },
      { row: "C", type: "standard", multiplier: 1.0 },
      { row: "D", type: "standard", multiplier: 1.0 },
      { row: "E", type: "standard", multiplier: 1.0 },
      { row: "F", type: "standard", multiplier: 1.0 },
      { row: "G", type: "standard", multiplier: 1.0 },
      { row: "H", type: "vip", multiplier: 1.5 },
      { row: "I", type: "vip", multiplier: 1.5 },
      { row: "J", type: "couple", multiplier: 2.0 },
    ];

    const seatsPerRow = studio.seatsPerRow || 10;
    const seats = [];

    seatConfig.forEach(({ row, type, multiplier }) => {
      for (let number = 1; number <= seatsPerRow; number++) {
        seats.push({
          studioId,
          code: `${row}${number}`,
          row,
          number,
          seatType: type,
          priceMultiplier: multiplier,
          isActive: true,
        });
      }
    });

    const createdSeats = await Seat.insertMany(seats, {
      ordered: false,
    });

    await Studio.findByIdAndUpdate(studioId, {
      totalSeats: createdSeats.length,
      rows: seatConfig.length,
    });

    const stats = {
      standard: seatConfig.filter((s) => s.type === "standard").length * seatsPerRow,
      vip: seatConfig.filter((s) => s.type === "vip").length * seatsPerRow,
      couple: seatConfig.filter((s) => s.type === "couple").length * seatsPerRow,
    };

    res.status(201).json({
      success: true,
      message: "Tạo danh sách ghế thành công",
      total: createdSeats.length,
      stats,
      data: createdSeats,
    });
  } catch (err) {
    res.status(400).json({
      message: err.message,
    });
  }
};

exports.updateSeat = async (req, res) => {
  try {
    const seat = await Seat.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    if (!seat) {
      return res.status(404).json({
        message: "Không tìm thấy ghế",
      });
    }

    res.status(200).json(seat);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
};

exports.deleteSeat = async (req, res) => {
  try {
    const seat = await Seat.findByIdAndDelete(req.params.id);

    if (!seat) {
      return res.status(404).json({
        message: "Không tìm thấy ghế",
      });
    }

    res.status(200).json({
      message: "Xóa ghế thành công",
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.deleteAllSeatsByStudio = async (req, res) => {
  try {
    const result = await Seat.deleteMany({ studioId: req.params.studioId });

    res.status(200).json({
      success: true,
      message: `Đã xóa ${result.deletedCount} ghế của phòng chiếu`,
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

exports.lockSeats = createBooking;

exports.unlockSeats = async (req, res) => {
  try {
    const userId = req.user?.id;
    const { showtimeId, bookingId, seats } = req.body;

    let booking;
    if (bookingId) {
      booking = await Booking.findOne({
        _id: bookingId,
        userId,
        status: "pending",
      });
    } else if (showtimeId && Array.isArray(seats)) {
      booking = await Booking.findOne({
        userId,
        showtimeId,
        status: "pending",
        "seats.code": { $in: seats },
      });
    }

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy phiên giữ ghế đang chờ của bạn",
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
      message: "Đã nhả ghế thành công, ghế đã có thể chọn lại.",
      data: { bookingId: booking._id },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

