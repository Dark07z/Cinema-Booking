const mongoose = require("mongoose");
const Showtime = require("../models/Showtime");
const Movie = require("../models/Movie");
const Seat = require("../models/Seat");
const Booking = require("../models/Booking");
const {
  CLEANUP_BUFFER_MINUTES,
  VALID_FORMATS,
  VALID_LANGUAGES,
  isValidDateStr,
  toDateStr,
  parseTimeToMinutes,
  buildScheduleInterval,
  intervalsOverlap,
  showtimeDayRangeUtc,
  isWeekendDateStr,
  validateMovieBioskopStudio,
  fetchNearbyStudioIntervals,
  formatConflictMessage,
  assertNoStudioConflict,
} = require("../services/showtimeScheduleService");

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function getVnNow() {
  const vn = new Date(Date.now() +  7 * 60 * 60 * 1000);
  return {
    todayStr: vn.toISOString().slice(0, 10),
    nowMinutes: vn.getUTCHours() * 60 + vn.getUTCMinutes(),
  };
}

function upcomingDateFilter() {
  const { todayStr } = getVnNow();
  return { date: { $gte: new Date(`${todayStr}T00:00:00.000Z`) } };
}

function isNotStartedYet(showtime) {
  const { todayStr, nowMinutes } = getVnNow();
  const showDateStr = toDateStr(showtime.date);
  if (!showDateStr) return false;

  if (showDateStr < todayStr) return false;
  if (showDateStr > todayStr) return true;

  const start = parseTimeToMinutes(showtime.startTime);
  return start === null ? true : start > nowMinutes;
}

// GET /api/showtimes
// Public
// Lấy toàn bộ danh sách suất chiếu + tìm kiếm + lọc + phân trang
exports.getAllShowtimes = async (req, res) => {
  try {
    // Các tham số truy vấn được cho phép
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

    // Kiểm tra xem có query parameter nào không hợp lệ không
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

    const query = { isActive: true, $and: [upcomingDateFilter()] };

    if (date) {
      const dateStr = toDateStr(date);
      if (dateStr) {
        query.$and = [
          upcomingDateFilter(),
          { date: showtimeDayRangeUtc(dateStr) },
        ];
        delete query.date;
      }
    }
    if (format) {
      query.format = format;
    }

    const found = await Showtime.find(query)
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

    let showtimes = found.filter(isNotStartedYet);
    // Tìm kiếm theo tiêu đề phim
    if (search) {
      showtimes = showtimes.filter((item) => {
        const title = item.movieId?.title?.toLowerCase() || "";
        const originalTitle = item.movieId?.originalTitle?.toLowerCase() || "";
        const searchLower = search.toLowerCase();
        return title.includes(searchLower) || originalTitle.includes(searchLower);
      });
    }

    // Lọc theo thể loại phim
    if (genre) {
      showtimes = showtimes.filter((item) => {
        if (Array.isArray(item.movieId?.genre)) {
          return item.movieId.genre.some((g) => g.toLowerCase() === genre.toLowerCase());
        }
        return item.movieId?.genre?.toLowerCase() === genre.toLowerCase();
      });
    }

    // Lọc theo địa điểm / thành phố
    if (location) {
      showtimes = showtimes.filter(
        (item) =>
          item.bioskopId?.locationId?.city?.toLowerCase() ===
          location.toLowerCase()
      );
    }

    // Lọc theo rạp chiếu phim
    if (bioskop) {
      showtimes = showtimes.filter(
        (item) =>
          item.bioskopId?.name?.toLowerCase() ===
          bioskop.toLowerCase()
      );
    }

    // Phân trang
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

// GET /api/movies/:movieId/showtimes
// Public
// Lấy toàn bộ lịch chiếu theo phim
exports.getShowtimesByMovie = async (req, res) => {
  try {
    const { movieId } = req.params;

    const found = await Showtime.find({ movieId, isActive: true, ...upcomingDateFilter() })
      .populate("studioId", "name screenType")
      .populate("bioskopId", "name address")
      .sort({ date: 1, startTime: 1 });

    const showtimes = found.filter(isNotStartedYet);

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

// GET /api/showtimes/:id
// Public
// Lấy thông tin chi tiết một suất chiếu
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

// GET /api/showtimes/:id/seats
// Public
// Lấy sơ đồ ghế + trạng thái đặt chỗ cho suất chiếu
exports.getSeatAvailability = async (req, res) => {
  try {
    const showtime = await Showtime.findById(req.params.id);

    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy suất chiếu",
      });
    }

    // Lấy tất cả ghế của phòng chiếu
    const allSeats = await Seat.find({
      studioId: showtime.studioId,
      isActive: true,
    }).sort({ row: 1, number: 1 });

    // Tìm các booking pending của suất chiếu này còn hiệu lực (đang tạm giữ ghế)
    const pendingBookings = await Booking.find({
      showtimeId: showtime._id,
      status: "pending",
      expiresAt: { $gt: new Date() },
    });

    const currentUserId = req.user?._id?.toString() || req.user?.id?.toString();

    const allPendingSeatIds = new Set();
    const lockedByOtherSeatIds = new Set();
    const lockedByMeSeatIds = new Set();
    let myActivePendingBooking = null;

    pendingBookings.forEach((b) => {
      const isMine = Boolean(currentUserId && b.userId.toString() === currentUserId);
      if (isMine && !myActivePendingBooking) {
        myActivePendingBooking = {
          _id: b._id,
          bookingCode: b.bookingCode,
          expiresAt: b.expiresAt,
          seats: b.seats,
          totalPrice: b.totalPrice,
        };
      }

      b.seats.forEach((s) => {
        if (s.seatId) {
          const sId = s.seatId.toString();
          allPendingSeatIds.add(sId);
          if (isMine) {
            lockedByMeSeatIds.add(sId);
          } else {
            lockedByOtherSeatIds.add(sId);
          }
        }
      });
    });

    // showtime.bookedSeats chứa cả ghế đã mua thật và ghế đang pending
    const bookedSeatIds = showtime.bookedSeats.map((id) => id.toString());

    const seats = allSeats.map((seat) => {
      const seatIdStr = seat._id.toString();

      // Ghế thực sự đã mua (confirmed): nằm trong bookedSeats nhưng không thuộc bất kỳ pending booking nào
      const isConfirmed =
        bookedSeatIds.includes(seatIdStr) && !allPendingSeatIds.has(seatIdStr);

      // Ghế đang bị NGƯỜI KHÁC tạm giữ
      const isLockedByOther = lockedByOtherSeatIds.has(seatIdStr);

      // Ghế đang được CHÍNH USER NÀY tạm giữ
      const isLockedByMe = lockedByMeSeatIds.has(seatIdStr);

      return {
        _id: seat._id,
        code: seat.code,
        row: seat.row,
        number: seat.number,
        seatType: seat.seatType,
        priceMultiplier: seat.priceMultiplier,
        // Tính giá thực tế
        price: Math.round(
          showtime.basePrice * showtime.dayMultiplier * seat.priceMultiplier
        ),
        isBooked: isConfirmed, 
        isLocked: isLockedByOther, 
        isLockedByMe,
        status: isConfirmed
          ? "booked"
          : isLockedByOther
          ? "locked"
          : isLockedByMe
          ? "locked_by_me"
          : "available",
      };
    });

    // Thống kê
    const stats = {
      total: seats.length,
      available: seats.filter((s) => !s.isBooked && !s.isLocked).length,
      locked: seats.filter((s) => s.isLocked).length,
      lockedByMe: seats.filter((s) => s.isLockedByMe).length,
      booked: seats.filter((s) => s.isBooked).length,
    };

    res.status(200).json({
      success: true,
      showtimeId: showtime._id,
      basePrice: showtime.basePrice,
      dayMultiplier: showtime.dayMultiplier,
      stats,
      seats,
      myPendingBooking: myActivePendingBooking,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Không thể lấy dữ liệu ghế ngồi",
      error: error.message,
    });
  }
};

// GET /api/showtimes/admin/list
// Admin
// Lấy danh sách suất chiếu cho quản trị (lọc ngày, rạp, phòng, phim, trạng thái, phân trang, kèm giờ kết thúc & thống kê ghế)
exports.getAdminShowtimes = async (req, res) => {
  try {
    const {
      date,
      dateFrom,
      dateTo,
      bioskopId,
      studioId,
      movieId,
      format,
      language,
      status = "all",
      search,
      page = 1,
      limit = 20,
    } = req.query;

    const query = {};

    if (status === "active") {
      query.isActive = true;
    } else if (status === "inactive") {
      query.isActive = false;
    }

    if (date && isValidDateStr(date)) {
      query.date = showtimeDayRangeUtc(date);
    } else if (dateFrom || dateTo) {
      const range = {};
      if (dateFrom && isValidDateStr(dateFrom)) {
        range.$gte = new Date(`${dateFrom}T00:00:00.000Z`);
      }
      if (dateTo && isValidDateStr(dateTo)) {
        range.$lte = new Date(`${dateTo}T23:59:59.999Z`);
      }
      if (Object.keys(range).length > 0) {
        query.date = range;
      }
    }

    if (bioskopId && mongoose.Types.ObjectId.isValid(bioskopId)) {
      query.bioskopId = bioskopId;
    }
    if (studioId && mongoose.Types.ObjectId.isValid(studioId)) {
      query.studioId = studioId;
    }
    if (movieId && mongoose.Types.ObjectId.isValid(movieId)) {
      query.movieId = movieId;
    }
    if (format) {
      query.format = format;
    }
    if (language) {
      query.language = language;
    }

    if (search && search.trim()) {
      const safeSearch = escapeRegex(search.trim());
      const matchingMovieIds = await Movie.find({
        $or: [
          { title: { $regex: safeSearch, $options: "i" } },
          { originalTitle: { $regex: safeSearch, $options: "i" } },
        ],
      }).distinct("_id");

      if (query.movieId) {
        const hasMatch = matchingMovieIds.some((id) => String(id) === String(query.movieId));
        query.movieId = hasMatch ? query.movieId : { $in: [] };
      } else {
        query.movieId = { $in: matchingMovieIds };
      }
    }

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const limitNumber = Math.min(200, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNumber - 1) * limitNumber;

    const [showtimes, totalItems] = await Promise.all([
      Showtime.find(query)
        .populate("movieId", "title originalTitle duration poster ageRating status")
        .populate("studioId", "name screenType studioCode totalSeats")
        .populate("bioskopId", "name address")
        .sort({ date: 1, startTime: 1 })
        .skip(skip)
        .limit(limitNumber)
        .lean(),
      Showtime.countDocuments(query),
    ]);

    let confirmedSeatsMap = new Map();
    if (showtimes.length > 0) {
      const showtimeIds = showtimes.map((s) => s._id);
      const seatCounts = await Booking.aggregate([
        {
          $match: {
            showtimeId: { $in: showtimeIds },
            status: "confirmed",
          },
        },
        {
          $group: {
            _id: "$showtimeId",
            confirmedSeatsCount: { $sum: { $size: "$seats" } },
            confirmedOrdersCount: { $sum: 1 },
          },
        },
      ]);
      confirmedSeatsMap = new Map(seatCounts.map((item) => [String(item._id), item]));
    }

    const enriched = showtimes.map((st) => {
      const dateStr = toDateStr(st.date);
      const interval = buildScheduleInterval({
        dateStr,
        startTime: st.startTime,
        durationMinutes: st.movieId?.duration || 120,
      });
      const bookedCount = st.bookedSeats?.length || 0;
      const stats = confirmedSeatsMap.get(String(st._id));
      const confirmedSeatsCount = stats?.confirmedSeatsCount || 0;

      return {
        ...st,
        dateStr,
        endTime: interval?.endTime || null,
        cleanupEndTime: interval?.cleanupEndTime || null,
        confirmedSeatsCount,
        confirmedOrdersCount: stats?.confirmedOrdersCount || 0,
        pendingSeatsCount: Math.max(0, bookedCount - confirmedSeatsCount),
        totalSeats: st.studioId?.totalSeats || 100,
      };
    });

    res.status(200).json({
      success: true,
      page: pageNumber,
      limit: limitNumber,
      totalItems,
      totalPages: Math.max(1, Math.ceil(totalItems / limitNumber)),
      cleanupBufferMinutes: CLEANUP_BUFFER_MINUTES,
      data: enriched,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Không thể lấy danh sách suất chiếu quản trị",
      error: error.message,
    });
  }
};

// POST /api/showtimes/showtimes
// Admin
// Thêm suất chiếu mới (kiểm tra trùng lịch theo thời lượng phim + 15p dọn phòng)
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
      isActive,
    } = req.body;

    if (!movieId || !bioskopId || !studioId || !date || !startTime || basePrice === undefined) {
      return res.status(400).json({
        success: false,
        message:
          "Vui lòng điền đầy đủ các trường bắt buộc (movieId, bioskopId, studioId, date, startTime, basePrice)",
      });
    }

    const dateStr = toDateStr(date);
    if (!dateStr) {
      return res.status(400).json({
        success: false,
        message: "Ngày chiếu không hợp lệ (định dạng YYYY-MM-DD)",
      });
    }

    const cleanStartTime = String(startTime).trim();
    if (parseTimeToMinutes(cleanStartTime) === null) {
      return res.status(400).json({
        success: false,
        message: "Giờ chiếu không hợp lệ (định dạng HH:mm, ví dụ 19:30)",
      });
    }

    const numericPrice = Number(basePrice);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Giá vé cơ bản phải là số không âm",
      });
    }

    const numericMultiplier = dayMultiplier !== undefined ? Number(dayMultiplier) : 1.0;
    if (!Number.isFinite(numericMultiplier) || numericMultiplier < 0.1) {
      return res.status(400).json({
        success: false,
        message: "Hệ số ngày phải từ 0.1 trở lên",
      });
    }

    const chosenFormat = format || "2D";
    if (!VALID_FORMATS.has(chosenFormat)) {
      return res.status(400).json({ success: false, message: "Định dạng chiếu không hợp lệ" });
    }

    const chosenLanguage = language || "sub";
    if (!VALID_LANGUAGES.has(chosenLanguage)) {
      return res.status(400).json({ success: false, message: "Ngôn ngữ chiếu không hợp lệ" });
    }

    const { movie } = await validateMovieBioskopStudio({ movieId, bioskopId, studioId });

    await assertNoStudioConflict({
      studioId,
      dateStr,
      startTime: cleanStartTime,
      movieDuration: movie.duration,
    });

    const showtime = await Showtime.create({
      movieId,
      bioskopId,
      studioId,
      date: new Date(`${dateStr}T00:00:00.000Z`),
      startTime: cleanStartTime,
      format: chosenFormat,
      language: chosenLanguage,
      basePrice: numericPrice,
      dayMultiplier: numericMultiplier,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      bookedSeats: [],
    });

    res.status(201).json({
      success: true,
      message: "Thêm suất chiếu thành công",
      data: showtime,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Không thể tạo suất chiếu",
    });
  }
};

// POST /api/showtimes/admin/bulk
// Admin
// Tạo nhiều khung giờ chiếu cùng lúc cho 1 phim / phòng / ngày
exports.createBulkShowtimes = async (req, res) => {
  try {
    const {
      movieId,
      bioskopId,
      studioId,
      date,
      startTimes,
      format = "2D",
      language = "sub",
      basePrice,
      dayMultiplier = 1.0,
      skipConflicts = true,
    } = req.body;

    if (
      !movieId ||
      !bioskopId ||
      !studioId ||
      !date ||
      !Array.isArray(startTimes) ||
      startTimes.length === 0 ||
      basePrice === undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn Phim, Rạp, Phòng, Ngày, Giá vé và ít nhất 1 khung giờ",
      });
    }

    const dateStr = toDateStr(date);
    if (!dateStr) {
      return res.status(400).json({ success: false, message: "Ngày chiếu không hợp lệ" });
    }

    if (!VALID_FORMATS.has(format) || !VALID_LANGUAGES.has(language)) {
      return res.status(400).json({ success: false, message: "Định dạng hoặc ngôn ngữ không hợp lệ" });
    }

    const numericPrice = Number(basePrice);
    const numericMultiplier = Number(dayMultiplier);
    if (!Number.isFinite(numericPrice) || numericPrice < 0 || !Number.isFinite(numericMultiplier) || numericMultiplier < 0.1) {
      return res.status(400).json({ success: false, message: "Giá vé hoặc hệ số ngày không hợp lệ" });
    }

    const uniqueTimes = [...new Set(startTimes.map((t) => String(t).trim()))].filter(Boolean);
    for (const time of uniqueTimes) {
      if (parseTimeToMinutes(time) === null) {
        return res.status(400).json({
          success: false,
          message: `Khung giờ "${time}" không hợp lệ (định dạng HH:mm)`,
        });
      }
    }
    uniqueTimes.sort((a, b) => parseTimeToMinutes(a) - parseTimeToMinutes(b));

    const { movie } = await validateMovieBioskopStudio({ movieId, bioskopId, studioId });
    const existingIntervals = await fetchNearbyStudioIntervals({ studioId, dateStr });

    const acceptedDocs = [];
    const acceptedIntervals = [...existingIntervals];
    const skipped = [];

    for (const startTime of uniqueTimes) {
      const candidate = buildScheduleInterval({
        dateStr,
        startTime,
        durationMinutes: movie.duration,
      });

      const conflict = acceptedIntervals.find((existing) => intervalsOverlap(candidate, existing));
      if (conflict) {
        skipped.push({ startTime, reason: formatConflictMessage(conflict) });
        continue;
      }

      acceptedIntervals.push({
        ...candidate,
        startTime,
        movieTitle: movie.title,
      });
      acceptedDocs.push({
        movieId,
        bioskopId,
        studioId,
        date: new Date(`${dateStr}T00:00:00.000Z`),
        startTime,
        format,
        language,
        basePrice: numericPrice,
        dayMultiplier: numericMultiplier,
        isActive: true,
        bookedSeats: [],
      });
    }

    if (!skipConflicts && skipped.length > 0) {
      return res.status(409).json({
        success: false,
        message: `${skipped[0].startTime}: ${skipped[0].reason}`,
        skipped,
      });
    }

    if (acceptedDocs.length === 0) {
      return res.status(409).json({
        success: false,
        message: skipped[0]?.reason || "Tất cả khung giờ đã chọn đều bị trùng lịch",
        skipped,
      });
    }

    const created = await Showtime.insertMany(acceptedDocs);

    res.status(201).json({
      success: true,
      message: `Đã xếp ${created.length} suất chiếu${skipped.length ? `, bỏ qua ${skipped.length} suất trùng giờ` : ""}.`,
      createdCount: created.length,
      skippedCount: skipped.length,
      data: created,
      skipped,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Không thể xếp lịch hàng loạt",
    });
  }
};

// POST /api/showtimes/admin/copy-day
// Admin
// Sao chép toàn bộ lịch chiếu từ 1 ngày sang ngày khác
exports.copyDayShowtimes = async (req, res) => {
  try {
    const { sourceDate, targetDate, bioskopId, studioId, autoWeekendMultiplier = true } = req.body;

    const sourceStr = toDateStr(sourceDate);
    const targetStr = toDateStr(targetDate);

    if (!sourceStr || !targetStr) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng chọn ngày nguồn và ngày đích hợp lệ",
      });
    }

    if (sourceStr === targetStr) {
      return res.status(400).json({
        success: false,
        message: "Ngày đích phải khác ngày nguồn",
      });
    }

    const sourceQuery = {
      isActive: true,
      date: showtimeDayRangeUtc(sourceStr),
    };
    if (bioskopId && bioskopId !== "all" && mongoose.Types.ObjectId.isValid(bioskopId)) {
      sourceQuery.bioskopId = bioskopId;
    }
    if (studioId && studioId !== "all" && mongoose.Types.ObjectId.isValid(studioId)) {
      sourceQuery.studioId = studioId;
    }

    const sourceShowtimes = await Showtime.find(sourceQuery)
      .populate("movieId", "title duration")
      .populate("bioskopId", "name isActive")
      .populate("studioId", "name status")
      .sort({ studioId: 1, startTime: 1 })
      .lean();

    if (sourceShowtimes.length === 0) {
      return res.status(404).json({
        success: false,
        message: `Không có suất chiếu đang hoạt động nào trong ngày ${sourceStr} để sao chép`,
      });
    }

    const targetIsWeekend = isWeekendDateStr(targetStr);
    const studioIntervalsCache = new Map();
    const toInsert = [];
    const skipped = [];

    for (const src of sourceShowtimes) {
      const studioIdObj = src.studioId?._id || src.studioId;
      const bioskopIdObj = src.bioskopId?._id || src.bioskopId;

      if (src.bioskopId && src.bioskopId.isActive === false) {
        skipped.push({
          startTime: src.startTime,
          movieTitle: src.movieId?.title || "Phim",
          reason: `Rạp "${src.bioskopId.name}" đang tạm ngưng hoạt động`,
        });
        continue;
      }

      if (src.studioId && src.studioId.status && src.studioId.status !== "active") {
        skipped.push({
          startTime: src.startTime,
          movieTitle: src.movieId?.title || "Phim",
          reason: `Phòng "${src.studioId.name}" hiện không ở trạng thái hoạt động (${src.studioId.status})`,
        });
        continue;
      }

      const studioKey = String(studioIdObj);
      if (!studioIntervalsCache.has(studioKey)) {
        const nearby = await fetchNearbyStudioIntervals({
          studioId: studioIdObj,
          dateStr: targetStr,
        });
        studioIntervalsCache.set(studioKey, nearby);
      }

      const studioIntervals = studioIntervalsCache.get(studioKey);
      const duration = src.movieId?.duration || 120;
      const candidate = buildScheduleInterval({
        dateStr: targetStr,
        startTime: src.startTime,
        durationMinutes: duration,
      });

      const conflict = studioIntervals.find((existing) => intervalsOverlap(candidate, existing));
      if (conflict) {
        skipped.push({
          startTime: src.startTime,
          movieTitle: src.movieId?.title || "Phim",
          reason: formatConflictMessage(conflict),
        });
        continue;
      }

      studioIntervals.push({
        ...candidate,
        startTime: src.startTime,
        movieTitle: src.movieId?.title || "Phim",
      });

      toInsert.push({
        movieId: src.movieId?._id || src.movieId,
        bioskopId: bioskopIdObj,
        studioId: studioIdObj,
        date: new Date(`${targetStr}T00:00:00.000Z`),
        startTime: src.startTime,
        format: src.format,
        language: src.language,
        basePrice: src.basePrice,
        dayMultiplier: autoWeekendMultiplier ? (targetIsWeekend ? 1.2 : 1.0) : src.dayMultiplier,
        isActive: true,
        bookedSeats: [],
      });
    }

    const created = toInsert.length > 0 ? await Showtime.insertMany(toInsert) : [];

    res.status(201).json({
      success: true,
      message: `Đã sao chép ${created.length} suất chiếu sang ${targetStr}${
        skipped.length ? `, bỏ qua ${skipped.length} suất trùng lịch` : ""
      }.`,
      copiedCount: created.length,
      skippedCount: skipped.length,
      data: created,
      skipped,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message || "Không thể sao chép lịch chiếu",
    });
  }
};

// PUT /api/showtimes/showtimes/:id
// Admin
// Cập nhật lịch chiếu (kiểm tra trùng giờ & bảo vệ suất đã có vé)
exports.updateShowtime = async (req, res) => {
  try {
    const existing = await Showtime.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy suất chiếu",
      });
    }

    const body = req.body || {};
    const activeBookingsCount = await Booking.countDocuments({
      showtimeId: existing._id,
      status: { $in: ["confirmed", "pending"] },
    });

    const nextMovieId = body.movieId ?? String(existing.movieId);
    const nextBioskopId = body.bioskopId ?? String(existing.bioskopId);
    const nextStudioId = body.studioId ?? String(existing.studioId);
    const nextDateStr = body.date ? toDateStr(body.date) : toDateStr(existing.date);
    const nextStartTime = body.startTime ? String(body.startTime).trim() : existing.startTime;

    if (!nextDateStr || parseTimeToMinutes(nextStartTime) === null) {
      return res.status(400).json({
        success: false,
        message: "Ngày hoặc giờ chiếu không hợp lệ",
      });
    }

    const scheduleChanged =
      String(nextMovieId) !== String(existing.movieId) ||
      String(nextBioskopId) !== String(existing.bioskopId) ||
      String(nextStudioId) !== String(existing.studioId) ||
      nextDateStr !== toDateStr(existing.date) ||
      nextStartTime !== existing.startTime;

    if (activeBookingsCount > 0 && scheduleChanged) {
      return res.status(409).json({
        success: false,
        message: `Suất chiếu đã có ${activeBookingsCount} đơn đặt vé/giữ chỗ, không thể đổi Phim, Rạp, Phòng hoặc Ngày/Giờ chiếu. Bạn chỉ có thể điều chỉnh trạng thái hoặc giá vé.`,
      });
    }

    const { movie } = await validateMovieBioskopStudio({
      movieId: nextMovieId,
      bioskopId: nextBioskopId,
      studioId: nextStudioId,
      requireActive: scheduleChanged,
    });

    if (scheduleChanged) {
      await assertNoStudioConflict({
        studioId: nextStudioId,
        dateStr: nextDateStr,
        startTime: nextStartTime,
        movieDuration: movie.duration,
        excludeShowtimeId: existing._id,
      });
    }

    const updatePayload = {};
    if (body.movieId !== undefined) updatePayload.movieId = nextMovieId;
    if (body.bioskopId !== undefined) updatePayload.bioskopId = nextBioskopId;
    if (body.studioId !== undefined) updatePayload.studioId = nextStudioId;
    if (body.date !== undefined) updatePayload.date = new Date(`${nextDateStr}T00:00:00.000Z`);
    if (body.startTime !== undefined) updatePayload.startTime = nextStartTime;
    if (body.format !== undefined) {
      if (!VALID_FORMATS.has(body.format)) {
        return res.status(400).json({ success: false, message: "Định dạng chiếu không hợp lệ" });
      }
      updatePayload.format = body.format;
    }
    if (body.language !== undefined) {
      if (!VALID_LANGUAGES.has(body.language)) {
        return res.status(400).json({ success: false, message: "Ngôn ngữ chiếu không hợp lệ" });
      }
      updatePayload.language = body.language;
    }
    if (body.basePrice !== undefined) {
      const price = Number(body.basePrice);
      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({ success: false, message: "Giá vé cơ bản không hợp lệ" });
      }
      updatePayload.basePrice = price;
    }
    if (body.dayMultiplier !== undefined) {
      const mult = Number(body.dayMultiplier);
      if (!Number.isFinite(mult) || mult < 0.1) {
        return res.status(400).json({ success: false, message: "Hệ số ngày không hợp lệ" });
      }
      updatePayload.dayMultiplier = mult;
    }
    if (body.isActive !== undefined) {
      updatePayload.isActive = Boolean(body.isActive);
    }

    const showtime = await Showtime.findByIdAndUpdate(req.params.id, updatePayload, {
      returnDocument: "after",
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: "Cập nhật suất chiếu thành công",
      data: showtime,
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Không thể cập nhật suất chiếu",
    });
  }
};

// DELETE /api/showtimes/showtimes/:id
// Admin
// Xóa suất chiếu (chặn nếu đã có vé đặt)
exports.deleteShowtime = async (req, res) => {
  try {
    const showtime = await Showtime.findById(req.params.id);
    if (!showtime) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy suất chiếu",
      });
    }

    const activeBookingsCount = await Booking.countDocuments({
      showtimeId: showtime._id,
      status: { $in: ["confirmed", "pending"] },
    });

    if (activeBookingsCount > 0) {
      return res.status(409).json({
        success: false,
        message: `Không thể xóa suất chiếu vì đang có ${activeBookingsCount} đơn đặt vé/giữ chỗ. Hãy chuyển sang "Tạm ngưng" thay vì xóa.`,
      });
    }

    await Showtime.deleteOne({ _id: showtime._id });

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
