const mongoose = require("mongoose");

const bioskopSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Tên rạp chiếu phim là bắt buộc"],
      trim: true,
    },
    locationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Location",
      required: [true, "Địa điểm rạp là bắt buộc"],
    },
    address: {
      type: String,
      required: [true, "Địa chỉ rạp là bắt buộc"],
    },
    hotline: { type: String },
    operatingHours: { type: String, default: "08:00 - 23:00" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Bioskop", bioskopSchema);
