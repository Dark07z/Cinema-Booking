const Showtime = require("../models/Showtime");
const Seat = require("../models/Seat");

exports.getAllShowtimes = async (req, res) => {
  try {
    const allowedQueries = [
      "search",
      "genre",
      "location",
      "bioskop",
      "date",
      "format",
      "page",
      "limit",
    ];

    const invalidQuery = Object.keys(req.query).find(
      (key) => !allowedQueries.includes(key)
    );

    if (invalidQuery) {
      return res.status(400).json({
        success: false,
        message: `Tham số truy vấn '${invalidQuery}' không hợp lệ. Vui lòng sử dụng các tham số được hỗ trợ.`,
        allowedQueries,
      });
    }

    const {
      search,
      genre,
      location,
      bioskop,
      date,
      format,
      page = 1,
      limit = 20,
    } = req.query;

    let query = { isActive: true };

    if (date) {
      query.date = date;
    }
    if (format) {
      query.format = format;
    }

    let showtimes = await Showtime.find(query)
      .populate("movieId")
      .populate("studioId", "name screenType studioCode")
      .populate({
        path: "bioskopId",
        populate: {
          path: "locationId",
        },
      })
      .sort({
        date: 1,
        startTime: 1,
      });

    if (search) {
      showtimes = showtimes.filter((item) => {
        const title = item.movieId?.title?.toLowerCase() || "";
        const originalTitle = item.movieId?.originalTitle?.toLowerCase() || "";
        const searchLower = search.toLowerCase();
        return title.includes(searchLower) || originalTitle.includes(searchLower);
      });
    }

    if (genre) {
      showtimes = showtimes.filter((item) => {
        if (Array.isArray(item.movieId?.genre)) {
          return item.movieId.genre.some((g) => g.toLowerCase() === genre.toLowerCase());
        }
        return item.movieId?.genre?.toLowerCase() === genre.toLowerCase();
      });
    }

    if (location) {
      showtimes = showtimes.filter(
        (item) =>
          item.bioskopId?.locationId?.city?.toLowerCase() ===
          location.toLowerCase()
      );
    }

    if (bioskop) {
      showtimes = showtimes.filter(
        (item) =>
          item.bioskopId?.name?.toLowerCase() ===
          bioskop.toLowerCase()
      );
    }

    const pageNumber = parseInt(page);
    const limitNumber = parseInt(limit);

    const totalItems = showtimes.length;

    const startIndex = (pageNumber - 1) * limitNumber;

    const paginatedData = showtimes.slice(
      startIndex,
      startIndex + limitNumber
    );

    res.status(200).json({
      success: true,
      page: pageNumber,
      limit: limitNumber,
      totalItems,
      totalPages: Math.ceil(totalItems / limitNumber),
      data: paginatedData,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Không thể lấy dữ liệu suất chiếu",
      error: error.message,
    });
  }
};

exports.getShowtimesByMovie = async (req, res) => {
  try {
    const { movieId } = req.params;

    const showtimes = await Showtime.find({ movieId, isActive: true })
      .populate("studioId", "name screenType")
      .populate("bioskopId", "name address")
      .sort({ date: 1, startTime: 1 });

    res.status(200).json({
      success: true,
      count: showtimes.length,
      data: showtimes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Không thể lấy danh sách suất chiếu",
      error: error.message,
    });
  }
};

exports.getShowtimeById = async (req, res) => {
  try {
    const showtime = await Showtime.findById(req.params.id)
      .populate("movieId")
      .populate("studioId", "name screenType studioCode totalSeats")
      .populate({
        path: "bioskopId",
        populate: {
          path: "locationId",
          select: "city",
        },
      });

    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy suất chiếu",
      });
    }

    res.status(200).json({
      success: true,
      data: showtime,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Không thể lấy thông tin chi tiết suất chiếu",
      error: error.message,
    });
  }
};

exports.getSeatAvailability = async (req, res) => {
  try {
    const showtime = await Showtime.findById(req.params.id);

    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy suất chiếu",
      });
    }

    const allSeats = await Seat.find({
      studioId: showtime.studioId,
      isActive: true,
    }).sort({ row: 1, number: 1 });

    const bookedSeatIds = showtime.bookedSeats.map((id) => id.toString());

    const seats = allSeats.map((seat) => ({
      _id: seat._id,
      code: seat.code,
      row: seat.row,
      number: seat.number,
      seatType: seat.seatType,
      priceMultiplier: seat.priceMultiplier,
      // Tính giá thực tế
      price: Math.round(showtime.basePrice * showtime.dayMultiplier * seat.priceMultiplier),
      isBooked: bookedSeatIds.includes(seat._id.toString()),
    }));

    const stats = {
      total: seats.length,
      available: seats.filter((s) => !s.isBooked).length,
      booked: seats.filter((s) => s.isBooked).length,
    };

    res.status(200).json({
      success: true,
      showtimeId: showtime._id,
      basePrice: showtime.basePrice,
      dayMultiplier: showtime.dayMultiplier,
      stats,
      seats,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Không thể lấy dữ liệu ghế ngồi",
      error: error.message,
    });
  }
};

exports.createShowtime = async (req, res) => {
  try {
    const {
      movieId,
      bioskopId,
      studioId,
      date,
      startTime,
      format,
      language,
      basePrice,
      dayMultiplier,
    } = req.body;

    if (!movieId || !bioskopId || !studioId || !date || !startTime || basePrice === undefined) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng điền đầy đủ các trường bắt buộc (movieId, bioskopId, studioId, date, startTime, basePrice)",
      });
    }

    const existingShowtime = await Showtime.findOne({
      studioId,
      date,
      startTime,
    });

    if (existingShowtime) {
      return res.status(409).json({
        success: false,
        message: "Phòng chiếu này đã có lịch chiếu vào thời gian đó",
      });
    }

    const showtime = await Showtime.create({
      movieId,
      bioskopId,
      studioId,
      date,
      startTime,
      format: format || "2D",
      language: language || "sub",
      basePrice,
      dayMultiplier: dayMultiplier || 1.0,
      bookedSeats: [],
    });

    res.status(201).json({
      success: true,
      message: "Thêm suất chiếu thành công",
      data: showtime,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Không thể tạo suất chiếu",
      error: error.message,
    });
  }
};

exports.updateShowtime = async (req, res) => {
  try {
    const showtime = await Showtime.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true,
      }
    );

    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy suất chiếu",
      });
    }

    res.status(200).json({
      success: true,
      message: "Cập nhật suất chiếu thành công",
      data: showtime,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Không thể cập nhật suất chiếu",
      error: error.message,
    });
  }
};

exports.deleteShowtime = async (req, res) => {
  try {
    const showtime = await Showtime.findByIdAndDelete(req.params.id);

    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy suất chiếu",
      });
    }

    res.status(200).json({
      success: true,
      message: "Xóa suất chiếu thành công",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Không thể xóa suất chiếu",
      error: error.message,
    });
  }
};
