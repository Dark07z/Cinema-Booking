const mongoose = require("mongoose");

const showtimeSchema = new mongoose.Schema(
  {
    movieId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Movie",
      required: [true, "Vui lòng chọn phim"],
    },
    bioskopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bioskop",
      required: [true, "Vui lòng chọn rạp chiếu phim"],
    },
    studioId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Studio",
      required: [true, "Vui lòng chọn phòng chiếu"],
    },
    date: {
      type: Date,
      required: [true, "Vui lòng nhập ngày chiếu"],
    },
    startTime: {
      type: String,
      required: [true, "Vui lòng nhập giờ chiếu"],
    },
    format: {
      type: String,
      enum: ["2D", "3D", "IMAX", "4DX"],
      default: "2D",
    },
    language: {
      type: String,
      enum: ["sub", "dub"],
      default: "sub",
    },
    basePrice: {
      type: Number,
      required: [true, "Vui lòng nhập giá vé cơ bản"],
      min: [0, "Giá vé không được là số âm"],
    },
    dayMultiplier: {
      type: Number,
      default: 1.0,
      min: 0.1,
    },
    bookedSeats: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Seat",
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

showtimeSchema.index({ studioId: 1, date: 1, startTime: 1 }, { unique: true });

module.exports = mongoose.model("Showtime", showtimeSchema);
