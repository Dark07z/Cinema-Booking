const Booking = require("../models/Booking");
const Showtime = require("../models/Showtime");
const { emitSeatUpdate } = require("../socket");

async function cleanupExpiredBookings() {
  try {
    const now = new Date();
    const expiredBookings = await Booking.find({
      status: "pending",
      expiresAt: { $lte: now },
    });

    for (const booking of expiredBookings) {
      const updated = await Booking.findOneAndUpdate(
        { _id: booking._id, status: "pending" },
        { $set: { status: "expired" } }
      );

      if (updated) {
        const seatIds = booking.seats.map((s) => s.seatId);
        await Showtime.findByIdAndUpdate(booking.showtimeId, {
          $pull: { bookedSeats: { $in: seatIds } },
        });

        console.log(
          `[Cleanup] Booking ${booking.bookingCode} đã hết hạn — giải phóng ${seatIds.length} ghế`
        );

        emitSeatUpdate(booking.showtimeId.toString(), {
          type: "SEATS_RELEASED",
          showtimeId: booking.showtimeId.toString(),
          seats: booking.seats.map((s) => ({ _id: s.seatId, code: s.code })),
        });
      }
    }

    if (expiredBookings.length > 0) {
      console.log(
        `[Cleanup] Đã xử lý ${expiredBookings.length} booking hết hạn`
      );
    }
  } catch (error) {
    console.error("[Cleanup] Lỗi:", error.message);
  }
}

module.exports = cleanupExpiredBookings;
