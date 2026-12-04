const Movie = require("../models/Movie");

exports.getMovies = async (req, res, next) => {
  try {
    const { search, genre, status, ageRating, page = 1, limit = 20 } = req.query;

    let query = {};

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { originalTitle: { $regex: search, $options: "i" } },
      ];
    }
    if (genre) {
      query.genre = genre;
    }
    if (status) {
      query.status = status;
    }
    if (ageRating) {
      query.ageRating = ageRating;
    }

    const pageNumber = parseInt(page, 10);
    const limitNumber = parseInt(limit, 10);
    const skip = (pageNumber - 1) * limitNumber;

    const [movies, totalItems] = await Promise.all([
      Movie.find(query).sort({ releaseDate: -1, createdAt: -1 }).skip(skip).limit(limitNumber),
      Movie.countDocuments(query),
    ]);

    res.status(200).json({
      success: true,
      data: movies,
      page: pageNumber,
      limit: limitNumber,
      totalItems,
      totalPages: Math.ceil(totalItems / limitNumber),
    });
  } catch (error) {
    next(error);
  }
};

exports.getNowShowing = async (req, res, next) => {
  try {
    const movies = await Movie.find({ status: "now_showing" }).sort({ isFeatured: -1, releaseDate: -1 });
    res.status(200).json({ success: true, count: movies.length, data: movies });
  } catch (error) {
    next(error);
  }
};

exports.getComingSoon = async (req, res, next) => {
  try {
    const movies = await Movie.find({ status: "coming_soon" }).sort({ releaseDate: 1 });
    res.status(200).json({ success: true, count: movies.length, data: movies });
  } catch (error) {
    next(error);
  }
};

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

exports.createMovie = async (req, res, next) => {
  try {
    const movie = await Movie.create(req.body);
    res.status(201).json({ success: true, message: "Thêm phim thành công", data: movie });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

exports.updateMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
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

exports.deleteMovie = async (req, res, next) => {
  try {
    const movie = await Movie.findByIdAndDelete(req.params.id);
    if (!movie) {
      return res.status(404).json({ success: false, message: "Không tìm thấy phim" });
    }
    res.status(200).json({ success: true, message: "Xóa phim thành công", data: {} });
  } catch (error) {
    next(error);
  }
};
