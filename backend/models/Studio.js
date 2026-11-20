const mongoose = require("mongoose");

const studioSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Tên phòng chiếu là bắt buộc"],
      trim: true,
    },
    studioCode: {
      type: String,
      required: [true, "Mã phòng chiếu là bắt buộc"],
      unique: true,
      trim: true,
    },
    bioskopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bioskop",
      required: [true, "Rạp chiếu phim là bắt buộc"],
    },
    screenType: {
      type: String,
      enum: ["2D", "3D", "IMAX", "4DX", "Dolby Atmos", "Gold Class"],
      default: "2D",
    },
    totalSeats: {
      type: Number,
      required: [true, "Tổng số ghế là bắt buộc"],
    },
    rows: {
      type: Number,
      required: [true, "Số hàng ghế là bắt buộc"],
    },
    seatsPerRow: {
      type: Number,
      required: [true, "Số ghế mỗi hàng là bắt buộc"],
    },
    status: {
      type: String,
      enum: ["active", "inactive", "maintenance"],
      default: "active",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Studio", studioSchema);
