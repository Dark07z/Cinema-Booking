const mongoose = require("mongoose");

const movieSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Tiêu đề phim là bắt buộc"],
      trim: true,
    },
    originalTitle: { type: String, trim: true },
    genre: {
      type: [String],
      required: [true, "Thể loại phim là bắt buộc"],
    },
    duration: {
      type: Number,
      required: [true, "Thời lượng phim là bắt buộc"],
      min: [1, "Thời lượng phim phải lớn hơn 0"],
    },
    director: { type: String, trim: true },
    cast: [{ type: String, trim: true }],
    country: { type: String, trim: true },
    language: { type: String, trim: true },

    ageRating: {
      type: String,
      enum: ["P", "T13", "T16", "T18", "C"],
      default: "P",
    },

    poster: { type: String },
    backgroundImage: { type: String },
    trailer: { type: String },
    description: { type: String },

    status: {
      type: String,
      enum: ["coming_soon", "now_showing", "ended"],
      default: "coming_soon",
    },
    releaseDate: { type: Date },
    isFeatured: { type: Boolean, default: false },

    rating: { type: Number, min: 0, max: 10, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

movieSchema.index({ title: "text", originalTitle: "text" });

module.exports = mongoose.model("Movie", movieSchema);
