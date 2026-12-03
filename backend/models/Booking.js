const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      unique: true,
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    showtimeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Showtime",
      required: true,
    },
    seats: [
      {
        seatId: { type: mongoose.Schema.Types.ObjectId, ref: "Seat" },
        code: String,
        seatType: String,
        price: Number,
      },
    ],
    totalPrice: { type: Number, required: true },
    concessions: [
      {
        name: { type: String, required: true },
        price: { type: Number, required: true },
        quantity: { type: Number, required: true },
      },
    ],
    discount: {
      voucherCode: { type: String, default: null },
      pointsUsed: { type: Number, default: 0 },
      amount: { type: Number, default: 0 },
    },
    status: {
      type: String,
      enum: ["pending", "confirmed", "cancelled", "expired", "overbooked"],
      default: "pending",
    },
    checkIn: {
      isDone: { type: Boolean, default: false },
      time: { type: Date, default: null },
      staffId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    cancelReason: {
      type: String,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  { timestamps: true }
);

bookingSchema.index({ status: 1, expiresAt: 1 });
bookingSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model("Booking", bookingSchema);