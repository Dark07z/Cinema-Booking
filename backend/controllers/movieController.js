const Movie = require("../models/Movie");
const Showtime = require("../models/Showtime");
const Booking = require("../models/Booking");

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getVnTodayDateStr() {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function normalizeStringArray(value) {
  if (Array.isArray(value)) {
    return value.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

// Lấy danh sách phim (kèm tìm kiếm, lọc theo thể loại/trạng thái/tuổi, phân trang)
exports.getMovies = async (req, res, next) => {
  try {
    const { search, genre, status, ageRating, includeStats, page = 1, limit = 20 } = req.query;

    const query = {};

    if (search) {
      const safeSearch = escapeRegex(search.trim());
      query.$or = [
        { title: { $regex: safeSearch, $options: "i" } },
        { originalTitle: { $regex: safeSearch, $options: "i" } },
      ];
    }
    if (genre) {
      query.genre = { $regex: `^${escapeRegex(genre.trim())}$`, $options: "i" };
    }
    if (status) {
      query.status = status;
    }
    if (ageRating) {
      query.ageRating = ageRating;
    }

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const limitNumber = Math.min(200, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNumber - 1) * limitNumber;

    const [movies, totalItems] = await Promise.all([
      Movie.find(query).sort({ releaseDate: -1, createdAt: -1 }).skip(skip).limit(limitNumber).lean(),
      Movie.countDocuments(query),
    ]);

    let enrichedMovies = movies;
    if (includeStats === "true" && movies.length > 0) {
      const movieIds = movies.map((m) => m._id);
      const todayShowtimeStart = new Date(`${getVnTodayDateStr()}T00:00:00.000Z`);
      const showtimeStats = await Showtime.aggregate([
        {
          $match: {
            movieId: { $in: movieIds },
            isActive: true,
            date: { $gte: todayShowtimeStart },
          },
        },
        {
          $group: {
            _id: "$movieId",
            upcomingShowtimesCount: { $sum: 1 },
          },
        },
      ]);

      const statsMap = new Map(showtimeStats.map((s) => [String(s._id), s.upcomingShowtimesCount]));
      enrichedMovies = movies.map((m) => ({
        ...m,
        upcomingShowtimesCount: statsMap.get(String(m._id)) || 0,
      }));
    }

    res.status(200).json({
      success: true,
      data: enrichedMovies,
      page: pageNumber,
      limit: limitNumber,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limitNumber)),
    });
  } catch (error) {
    next(error);
  }
};

// Lấy phim đang chiếu (now_showing)
exports.getNowShowing = async (req, res, next) => {
  try {
    const movies = await Movie.find({ status: "now_showing" }).sort({ isFeatured: -1, releaseDate: -1 });
    res.status(200).json({ success: true, count: movies.length, data: movies });
  } catch (error) {
    next(error);
  }
};

// Lấy phim sắp chiếu (coming_soon)
exports.getComingSoon = async (req, res, next) => {
  try {
    const movies = await Movie.find({ status: "coming_soon" }).sort({ releaseDate: 1 });
    res.status(200).json({ success: true, count: movies.length, data: movies });
  } catch (error) {
    next(error);
  }
};

// Lấy chi tiết phim theo ID
exports.getMovieById = async (req, res, next) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      return res.status(404).json({ success: false, message: "Không tìm thấy phim" });
    }
    res.status(200).json({ success: true, data: movie });
  } catch (error) {
    next(error);
  }
};

// Tạo phim mới (Admin)
exports.createMovie = async (req, res, next) => {
  try {
    const movie = await Movie.create(req.body);
    res.status(201).json({ success: true, message: "Thêm phim thành công", data: movie });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Cập nhật thông tin phim (Admin)
exports.updateMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findByIdAndUpdate(req.params.id, req.body, {
      returnDocument: "after",
      runValidators: true,
    });
    if (!movie) {
      return res.status(404).json({ success: false, message: "Không tìm thấy phim" });
    }
    res.status(200).json({ success: true, message: "Cập nhật phim thành công", data: movie });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Import nhanh nhiều phim từ JSON (Admin)
exports.bulkImportMovies = async (req, res) => {
  try {
    const rawItems = Array.isArray(req.body)
      ? req.body
      : Array.isArray(req.body?.movies)
      ? req.body.movies
      : req.body && typeof req.body === "object"
      ? [req.body]
      : [];

    if (rawItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng cung cấp JSON chứa ít nhất 1 bộ phim hợp lệ",
      });
    }

    if (rawItems.length > 50) {
      return res.status(400).json({
        success: false,
        message: "Chỉ hỗ trợ import tối đa 50 phim mỗi lần",
      });
    }

    const created = [];
    const errors = [];

    for (let index = 0; index < rawItems.length; index += 1) {
      const item = rawItems[index];
      if (!item || typeof item !== "object") {
        errors.push({ index, title: "Không xác định", message: "Mục dữ liệu không hợp lệ" });
        continue;
      }

      const genre = normalizeStringArray(item.genre);
      const cast = normalizeStringArray(item.cast);

      try {
        const movie = await Movie.create({
          ...item,
          title: typeof item.title === "string" ? item.title.trim() : item.title,
          originalTitle:
            typeof item.originalTitle === "string" ? item.originalTitle.trim() : item.originalTitle,
          genre,
          cast,
          duration: Number(item.duration),
        });
        created.push(movie);
      } catch (err) {
        errors.push({
          index,
          title: item.title || `Mục #${index + 1}`,
          message: err.message,
        });
      }
    }

    if (created.length === 0) {
      return res.status(400).json({
        success: false,
        message: errors[0]?.message || "Không thể import phim nào từ dữ liệu đã gửi",
        createdCount: 0,
        failedCount: errors.length,
        errors,
      });
    }

    res.status(201).json({
      success: true,
      message: `Đã thêm ${created.length} phim thành công${errors.length ? `, ${errors.length} phim lỗi` : ""}.`,
      createdCount: created.length,
      failedCount: errors.length,
      data: created,
      errors,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// Xóa phim (Admin)
exports.deleteMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      return res.status(404).json({ success: false, message: "Không tìm thấy phim" });
    }

    const showtimeIds = await Showtime.find({ movieId: movie._id }).distinct("_id");
    if (showtimeIds.length > 0) {
      const activeBookingsCount = await Booking.countDocuments({
        showtimeId: { $in: showtimeIds },
        status: { $in: ["confirmed", "pending"] },
      });

      if (activeBookingsCount > 0) {
        return res.status(409).json({
          success: false,
          message: `Không thể xóa phim vì đang có ${activeBookingsCount} đơn đặt vé liên kết. Vui lòng chuyển trạng thái phim sang "Đã dừng chiếu".`,
        });
      }

      return res.status(409).json({
        success: false,
        message: `Phim đang có ${showtimeIds.length} suất chiếu. Vui lòng xóa các suất chiếu trước hoặc chuyển phim sang "Đã dừng chiếu".`,
      });
    }

    await Movie.deleteOne({ _id: movie._id });
    res.status(200).json({ success: true, message: "Xóa phim thành công", data: {} });
  } catch (error) {
    next(error);
  }
};
