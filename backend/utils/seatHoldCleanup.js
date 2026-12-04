const Booking = require("../models/Booking");
const Showtime = require("../models/Showtime");
const { emitSeatUpdate } = require("../socket");
const { expirePendingTransactions } = require("../services/bookingLifecycleService");

async function cleanupExpiredBookings() {
  try {
    const now = new Date();
    const expiredBookings = await Booking.find({
      status: "pending",
      expiresAt: { $lte: now },
    });

    const expiredIds = [];

    for (const booking of expiredBookings) {
      const updated = await Booking.findOneAndUpdate(
        { _id: booking._id, status: "pending" },
        { $set: { status: "expired" } }
      );

      if (updated) {
        expiredIds.push(booking._id);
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

    if (expiredIds.length > 0) {
      await expirePendingTransactions(expiredIds, {
        status: "expired",
        note: "Tự động hết hạn do quá thời gian giữ ghế",
      });
      console.log(`[Cleanup] Đã xử lý ${expiredIds.length} booking hết hạn`);
    }
  } catch (error) {
    console.error("[Cleanup] Lỗi:", error.message);
  }
}

module.exports = cleanupExpiredBookings;
