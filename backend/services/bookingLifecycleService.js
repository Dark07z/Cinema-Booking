const Booking = require("../models/Booking");
const Showtime = require("../models/Showtime");
const Transaction = require("../models/Transaction");
const { emitSeatUpdate } = require("../socket");
const { sendTicketConfirmationEmail } = require("./emailService");
const { adjustUserLoyaltyAndSpending } = require("./loyaltyService");

async function expirePendingTransactions(
  bookingIds,
  { status = "expired", excludeTransactionId = null, note = null } = {}
) {
  const normalizedIds = (Array.isArray(bookingIds) ? bookingIds : [bookingIds]).filter(Boolean);
  if (normalizedIds.length === 0) return;

  const filter = {
    bookingId: { $in: normalizedIds },
    status: "pending",
  };
  if (excludeTransactionId) {
    filter._id = { $ne: excludeTransactionId };
  }

  const updateFields = { status };
  if (note) {
    updateFields.adminNote = note;
  }

  await Transaction.updateMany(filter, { $set: updateFields });
}

async function releaseSeatsAndUpdateBooking(
  booking,
  { targetStatus = "cancelled", cancelReason = null } = {}
) {
  if (!booking) return null;

  const shouldReleaseSeats = booking.status === "pending" || booking.status === "confirmed";
  const seatIds = (booking.seats || []).map((s) => s.seatId).filter(Boolean);

  booking.status = targetStatus;
  if (targetStatus === "cancelled") {
    booking.cancelledAt = new Date();
    if (cancelReason) {
      booking.cancelReason = cancelReason;
    }
  }
  await booking.save();

  if (shouldReleaseSeats && seatIds.length > 0) {
    await Showtime.findByIdAndUpdate(booking.showtimeId, {
      $pull: { bookedSeats: { $in: seatIds } },
    });

    emitSeatUpdate(booking.showtimeId.toString(), {
      type: "SEATS_RELEASED",
      showtimeId: booking.showtimeId.toString(),
      seats: booking.seats.map((s) => ({ _id: s.seatId, code: s.code })),
    });
  }

  return booking;
}

async function confirmBookingAndRewardUser({ bookingId, userId, amount = 0 }) {
  const booking = await Booking.findById(bookingId);
  if (!booking) return null;

  const seatIds = (booking.seats || []).map((s) => s.seatId).filter(Boolean);

  if (booking.status === "expired" || booking.status === "cancelled") {
    const reLocked = await Showtime.findOneAndUpdate(
      { _id: booking.showtimeId, bookedSeats: { $nin: seatIds } },
      { $push: { bookedSeats: { $each: seatIds } } }
    );

    booking.status = reLocked ? "confirmed" : "overbooked";
    if (reLocked) {
      booking.cancelledAt = null;
      booking.cancelReason = null;
    }
    await booking.save();

    if (!reLocked) {
      console.warn(`[Overbooking] Booking ${booking.bookingCode} đã bị đặt mất trong lúc hết hạn!`);
    }
  } else if (booking.status === "pending") {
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

  const paidAmount = Math.max(0, Number(amount) || 0);
  const pointsEarned = Math.floor(paidAmount / 10000);
  const pointsUsed = booking?.discount?.pointsUsed || 0;

  await adjustUserLoyaltyAndSpending({
    userId: userId || booking.userId,
    deltaSpent: paidAmount,
    deltaPoints: pointsEarned - pointsUsed,
  });

  return booking;
}

async function reverseUserRewardAfterRefund({ booking, userId, amount = 0 }) {
  const paidAmount = Math.max(0, Number(amount) || 0);
  const pointsEarned = Math.floor(paidAmount / 10000);
  const pointsUsed = booking?.discount?.pointsUsed || 0;

  await adjustUserLoyaltyAndSpending({
    userId: userId || booking?.userId,
    deltaSpent: -paidAmount,
    deltaPoints: pointsUsed - pointsEarned,
  });
}

module.exports = {
  expirePendingTransactions,
  releaseSeatsAndUpdateBooking,
  confirmBookingAndRewardUser,
  reverseUserRewardAfterRefund,
};
