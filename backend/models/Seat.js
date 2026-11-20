const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema(
  {
    studioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Studio",
      required: [true, "studioId là bắt buộc"],
    },
    code: {
      type: String,
      required: [true, "Mã ghế là bắt buộc"],
      uppercase: true,
      trim: true,
    },
    row: { type: String, required: true, uppercase: true },
    number: { type: Number, required: true },
    seatType: {
      type: String,
      enum: ["standard", "vip", "couple"],
      default: "standard",
    },
    priceMultiplier: {
      type: Number,
      default: 1.0,
      min: [0.1, "Hệ số giá phải lớn hơn 0"],
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

seatSchema.index({ studioId: 1, code: 1 }, { unique: true });

module.exports = mongoose.model("Seat", seatSchema);
