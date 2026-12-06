const Seat = require("../models/Seat");
const Studio = require("../models/Studio");
const Showtime = require("../models/Showtime");
const Booking = require("../models/Booking");
const { createBooking } = require("./bookingController");
const { emitSeatUpdate } = require("../socket");

const SEAT_PRICE_MULTIPLIERS = {
  standard: 1.0,
  vip: 1.5,
  couple: 2.0,
};

exports.getAllSeats = async (req, res) => {
  try {
    const seats = await Seat.find().populate("studioId");

    res.status(200).json({
      success: true,
      count: seats.length,
      data: seats,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

exports.getSeatById = async (req, res) => {
  try {
    const seat = await Seat.findById(req.params.id).populate("studioId");

    if (!seat) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy ghế",
      });
    }

    res.status(200).json({
      success: true,
      count: 1,
      data: seat,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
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
    const {
      studioId,
      layoutType = "with_couple",
      overwrite = false,
    } = req.body;

    if (!studioId) {
      return res.status(400).json({
        success: false,
        message: "studioId là bắt buộc",
      });
    }

    if (!["with_couple", "all_single"].includes(layoutType)) {
      return res.status(400).json({
        success: false,
        message: "layoutType phải là 'with_couple' hoặc 'all_single'",
      });
    }

    const studio = await Studio.findById(studioId);
    if (!studio) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy phòng chiếu",
      });
    }

    const existingSeats = await Seat.countDocuments({ studioId });
    if (existingSeats > 0) {
      if (overwrite === true) {
        await Seat.deleteMany({ studioId });
      } else {
        return res.status(409).json({
          success: false,
          message: `Phòng chiếu đã có ${existingSeats} ghế. Hãy xóa ghế cũ trước khi tạo mới.`,
        });
      }
    }

    const rowCount = Math.min(26, Math.max(1, Number(studio.rows) || 10));
    const seatsPerRow = Math.max(1, Number(studio.seatsPerRow) || 10);
    const hasCoupleRow = layoutType === "with_couple" && rowCount >= 2;
    const vipCount = hasCoupleRow
      ? rowCount <= 2
        ? 0
        : rowCount === 3
        ? 1
        : 2
      : rowCount <= 1
      ? 0
      : rowCount <= 3
      ? 1
      : 2;

    const seats = [];

    for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
      const row = String.fromCharCode(65 + rowIndex);
      const isCoupleRow = hasCoupleRow && rowIndex === rowCount - 1;

      if (isCoupleRow) {
        let coupleOrder = 1;
        for (let num = 1; num <= seatsPerRow; num += 2) {
          if (num + 1 <= seatsPerRow) {
            seats.push({
              studioId,
              code: `${row}${num}-${num + 1}`,
              row,
              number: coupleOrder,
              seatType: "couple",
              priceMultiplier: SEAT_PRICE_MULTIPLIERS.couple,
              isActive: true,
            });
            coupleOrder += 1;
          } else {
            // Odd trailing seat at end of couple row falls back to standard
            seats.push({
              studioId,
              code: `${row}${num}`,
              row,
              number: num,
              seatType: "standard",
              priceMultiplier: SEAT_PRICE_MULTIPLIERS.standard,
              isActive: true,
            });
          }
        }
        continue;
      }

      const vipStartIndex = hasCoupleRow
        ? rowCount - 1 - vipCount
        : rowCount - vipCount;
      const seatType = rowIndex >= vipStartIndex ? "vip" : "standard";
      const priceMultiplier = SEAT_PRICE_MULTIPLIERS[seatType];

      for (let number = 1; number <= seatsPerRow; number++) {
        seats.push({
          studioId,
          code: `${row}${number}`,
          row,
          number,
          seatType,
          priceMultiplier,
          isActive: true,
        });
      }
    }

    const createdSeats = await Seat.insertMany(seats, {
      ordered: false,
    });

    const totalCapacity = createdSeats.reduce(
      (sum, s) => sum + (s.seatType === "couple" ? 2 : 1),
      0
    );

    await Studio.findByIdAndUpdate(studioId, {
      totalSeats: totalCapacity,
      rows: rowCount,
    });

    const stats = {
      standard: createdSeats.filter((s) => s.seatType === "standard").length,
      vip: createdSeats.filter((s) => s.seatType === "vip").length,
      couple: createdSeats.filter((s) => s.seatType === "couple").length,
    };

    res.status(201).json({
      success: true,
      message: `Đã khởi tạo ${createdSeats.length} ghế (${totalCapacity} chỗ ngồi) thành công`,
      total: createdSeats.length,
      totalCapacity,
      stats,
      data: createdSeats,
    });
  } catch (err) {
    res.status(400).json({
      success: false,
      message: err.message,
    });
  }
};

exports.updateSeat = async (req, res) => {
  try {
    const updatePayload = { ...req.body };

    if (
      updatePayload.seatType &&
      (updatePayload.priceMultiplier === undefined ||
        updatePayload.priceMultiplier === null)
    ) {
      const defaultMultiplier = SEAT_PRICE_MULTIPLIERS[updatePayload.seatType];
      if (defaultMultiplier !== undefined) {
        updatePayload.priceMultiplier = defaultMultiplier;
      }
    }

    const seat = await Seat.findByIdAndUpdate(req.params.id, updatePayload, {
      new: true,
      runValidators: true,
    });

    if (!seat) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy ghế",
      });
    }

    res.status(200).json({
      success: true,
      message: "Cập nhật ghế thành công",
      data: seat,
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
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

