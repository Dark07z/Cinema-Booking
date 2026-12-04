const Movie = require("../models/Movie");
const Bioskop = require("../models/Bioskop");
const Studio = require("../models/Studio");
const Showtime = require("../models/Showtime");
const Booking = require("../models/Booking");
const User = require("../models/User");
const Transaction = require("../models/Transaction");
const StaffActivation = require("../models/StaffActivation");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { issueStaffActivationOtp } = require("../services/staffService");
const {
  toVnDateStr,
  addDaysToDateStr,
  vnStartOfDay,
  vnEndOfDay,
} = require("../utils/vnDate");
const { getExecutiveAnalytics } = require("../services/adminAnalyticsService");

exports.getDashboard = async (req, res) => {
  try {
    const { range, from, to, bioskopId } = req.query;

    const [
      totalMovies,
      totalBioskop,
      totalStudios,
      totalShowtimes,
      totalBookings,
      confirmedBookings,
      pendingBookings,
      totalUsers,
      revenue,
      recentBookings,
      popularMovies,
      executive,
    ] = await Promise.all([
      Movie.countDocuments(),
      Bioskop.countDocuments(),
      Studio.countDocuments(),
      Showtime.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({ status: "confirmed" }),
      Booking.countDocuments({ status: "pending" }),
      User.countDocuments(),
      Transaction.aggregate([
        {
          $match: {
            status: "success",
          },
        },
        {
          $group: {
            _id: null,
            totalRevenue: {
              $sum: "$amount",
            },
            totalTransactions: {
              $sum: 1,
            },
          },
        },
      ]),
      Booking.find({ status: "confirmed" })
        .populate("userId", "name email")
        .populate({
          path: "showtimeId",
          populate: [
            { path: "movieId", select: "title poster" },
            { path: "bioskopId", select: "name" },
            { path: "studioId", select: "name screenType" },
          ],
        })
        .sort({ createdAt: -1 })
        .limit(10),
      Booking.aggregate([
        {
          $match: { status: "confirmed" },
        },
        {
          $lookup: {
            from: "showtimes",
            localField: "showtimeId",
            foreignField: "_id",
            as: "showtime",
          },
        },
        { $unwind: "$showtime" },
        {
          $group: {
            _id: "$showtime.movieId",
            totalBookings: { $sum: 1 },
            totalSeats: { $sum: { $size: "$seats" } },
            totalRevenue: { $sum: "$totalPrice" },
          },
        },
        { $sort: { totalSeats: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "movies",
            localField: "_id",
            foreignField: "_id",
            as: "movie",
          },
        },
        { $unwind: "$movie" },
        {
          $project: {
            movieId: "$_id",
            title: "$movie.title",
            poster: "$movie.poster",
            genre: "$movie.genre",
            ageRating: "$movie.ageRating",
            totalBookings: 1,
            totalSeats: 1,
            totalRevenue: 1,
          },
        },
      ]),
      getExecutiveAnalytics({ range, from, to, bioskopId }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalMovies,
        totalBioskop,
        totalStudios,
        totalShowtimes,
        totalBookings,
        confirmedBookings,
        pendingBookings,
        totalUsers,
        totalRevenue: revenue[0]?.totalRevenue || 0,
        totalSuccessTransactions: revenue[0]?.totalTransactions || 0,
        recentBookings,
        popularMovies,
        executive,
      },
    });
  } catch (error) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getBookingSummary = async (req, res) => {
  try {
    const [
      totalBooking,
      confirmedBooking,
      pendingBooking,
      cancelledBooking,
      expiredBooking,
      overbookedBooking,
      successTransaction,
      pendingTransaction,
      failedTransaction,
      expiredTransaction,
      refundedTransaction,
    ] = await Promise.all([
      Booking.countDocuments(),
      Booking.countDocuments({ status: "confirmed" }),
      Booking.countDocuments({ status: "pending" }),
      Booking.countDocuments({ status: "cancelled" }),
      Booking.countDocuments({ status: "expired" }),
      Booking.countDocuments({ status: "overbooked" }),
      Transaction.countDocuments({ status: "success" }),
      Transaction.countDocuments({ status: "pending" }),
      Transaction.countDocuments({ status: "failed" }),
      Transaction.countDocuments({ status: "expired" }),
      Transaction.countDocuments({ status: "refunded" }),
    ]);

    const revenue = await Transaction.aggregate([
      {
        $match: {
          status: "success",
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: "$amount",
          },
        },
      },
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalBooking,
        confirmedBooking,
        pendingBooking,
        cancelledBooking,
        expiredBooking,
        overbookedBooking,
        successTransaction,
        pendingTransaction,
        failedTransaction,
        expiredTransaction,
        refundedTransaction,
        totalRevenue: revenue[0]?.totalRevenue || 0,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getReport = async (req, res) => {
  try {
    const todayStr = toVnDateStr();
    const todayStart = vnStartOfDay(todayStr);
    const todayEnd = vnEndOfDay(todayStr);
    const lastWeekStart = vnStartOfDay(addDaysToDateStr(todayStr, -6));
    const monthStart = vnStartOfDay(`${todayStr.slice(0, 8)}01`);

    const [reportFacets, nowShowingMovies, activeShowtimes] = await Promise.all([
      Transaction.aggregate([
        { $match: { status: "success" } },
        {
          $addFields: {
            effectiveDate: { $ifNull: ["$paymentDate", "$createdAt"] },
          },
        },
        {
          $facet: {
            today: [
              { $match: { effectiveDate: { $gte: todayStart, $lte: todayEnd } } },
              { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
            ],
            weekly: [
              { $match: { effectiveDate: { $gte: lastWeekStart, $lte: todayEnd } } },
              { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
            ],
            monthly: [
              { $match: { effectiveDate: { $gte: monthStart, $lte: todayEnd } } },
              { $group: { _id: null, total: { $sum: "$amount" }, count: { $sum: 1 } } },
            ],
          },
        },
      ]),
      Movie.countDocuments({ status: "now_showing" }),
      Showtime.find({ isActive: true })
        .populate("movieId", "title poster ageRating")
        .populate("studioId", "name screenType")
        .populate("bioskopId", "name")
        .sort({ date: 1, startTime: 1 })
        .limit(20),
    ]);

    const facets = reportFacets[0] || {};
    const todayRevenueResult = facets.today || [];
    const weeklyRevenueResult = facets.weekly || [];
    const monthlyRevenueResult = facets.monthly || [];

    res.status(200).json({
      success: true,
      data: {
        todayRevenue: todayRevenueResult[0]?.total || 0,
        todayTransactions: todayRevenueResult[0]?.count || 0,
        weeklyRevenue: weeklyRevenueResult[0]?.total || 0,
        weeklyTransactions: weeklyRevenueResult[0]?.count || 0,
        monthlyRevenue: monthlyRevenueResult[0]?.total || 0,
        monthlyTransactions: monthlyRevenueResult[0]?.count || 0,
        nowShowingMovies,
        activeShowtimes,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.getAllUsers = async (req, res) => {
  try {
    const { search, role, tier, page = 1, limit = 15 } = req.query;
    const query = {};

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ];
    }

    if (role) {
      query.role = role;
    }

    if (tier) {
      query.membershipTier = tier;
    }

    const skip = (Number(page) - 1) * Number(limit);
    const totalUsers = await User.countDocuments(query);
    const users = await User.find(query)
      .select("-password -refreshToken")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    res.status(200).json({
      success: true,
      data: users,
      totalItems: totalUsers,
      totalPages: Math.ceil(totalUsers / Number(limit)),
      currentPage: Number(page),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.createStaff = async (req, res) => {
  let user;

  try {
    const body = req.body || {};
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";

    if (!name || !email || (body.phone !== undefined && typeof body.phone !== "string")) {
      return res.status(400).json({
        success: false,
        message: "Vui lòng nhập họ tên, email hợp lệ và số điện thoại dạng văn bản",
      });
    }

    if (!/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Định dạng email không hợp lệ",
      });
    }

    const existingUser = await User.findOne({
      $or: [{ email }, ...(phone ? [{ phone }] : [])],
    }).select("email phone");

    if (existingUser) {
      const message =
        existingUser.email === email
          ? "Email này đã được đăng ký"
          : "Số điện thoại này đã được sử dụng";
      return res.status(409).json({ success: false, message });
    }

    const temporaryPassword = crypto.randomBytes(32).toString("hex");
    const password = await bcrypt.hash(temporaryPassword, 10);
    user = await User.create({
      name,
      email,
      phone: phone || undefined,
      password,
      role: "staff",
      status: "inactive",
    });

    await issueStaffActivationOtp(email);

    return res.status(201).json({
      success: true,
      message: "Đã tạo tài khoản Staff và gửi mã kích hoạt qua email.",
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        status: user.status,
      },
    });
  } catch (error) {
    if (user) {
      try {
        await User.deleteOne({ _id: user._id, role: "staff", status: "inactive" });
        await StaffActivation.deleteOne({ email: user.email });
      } catch (cleanupError) {
        console.error("Dọn tài khoản Staff chưa gửi được email thất bại:", cleanupError.message);
      }
    }

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email hoặc số điện thoại này đã được sử dụng",
      });
    }

    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((value) => value.message);
      return res.status(400).json({ success: false, message: messages.join(", ") });
    }

    console.error("Cấp tài khoản Staff thất bại:", error.message);
    return res.status(500).json({
      success: false,
      message: "Không thể cấp tài khoản Staff hoặc gửi email kích hoạt",
    });
  }
};

exports.resendStaffActivation = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("email role status");
    if (!user || user.role !== "staff") {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản Staff",
      });
    }

    if (user.status !== "inactive") {
      return res.status(409).json({
        success: false,
        message: "Tài khoản Staff này đã được kích hoạt",
      });
    }

    const existingActivation = await StaffActivation.findOne({ email: user.email }).select("updatedAt");
    if (
      existingActivation &&
      Date.now() - existingActivation.updatedAt.getTime() < 60 * 1000
    ) {
      return res.status(429).json({
        success: false,
        message: "Vui lòng chờ ít nhất 1 phút trước khi gửi lại mã",
      });
    }

    await issueStaffActivationOtp(user.email);
    return res.status(200).json({
      success: true,
      message: "Đã gửi lại mã kích hoạt qua email",
    });
  } catch (error) {
    console.error("Gửi lại mã kích hoạt Staff thất bại:", error.message);
    return res.status(500).json({
      success: false,
      message: "Không thể gửi mã kích hoạt lúc này",
    });
  }
};

exports.updateUserRole = async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!["user", "staff", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Vai trò không hợp lệ (user, staff, admin)",
      });
    }

    const currentUser = await User.findById(id).select("role");
    if (!currentUser) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }
    if (role === "staff" && currentUser.role !== "staff") {
      return res.status(400).json({
        success: false,
        message: "Vui lòng dùng chức năng cấp tài khoản Staff để gửi OTP kích hoạt",
      });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { role },
      { returnDocument: "after", runValidators: true }
    ).select("-password -refreshToken");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    res.status(200).json({
      success: true,
      message: `Đã cập nhật quyền thành công sang [${role.toUpperCase()}]`,
      data: user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.updateUserPoints = async (req, res) => {
  try {
    const { id } = req.params;
    const { loyaltyPoints, membershipTier } = req.body;

    const updateFields = {};
    if (loyaltyPoints !== undefined) updateFields.loyaltyPoints = Number(loyaltyPoints);
    if (membershipTier) updateFields.membershipTier = membershipTier;

    const user = await User.findByIdAndUpdate(id, updateFields, {
      returnDocument: "after",
      runValidators: true,
    }).select("-password -refreshToken");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    res.status(200).json({
      success: true,
      message: "Cập nhật điểm hội viên thành công",
      data: user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

exports.setUserLock = async (req, res) => {
  try {
    const { id } = req.params;
    const { isLocked } = req.body || {};

    if (typeof isLocked !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "Trạng thái khóa tài khoản không hợp lệ",
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy tài khoản",
      });
    }

    if (!["user", "staff"].includes(user.role)) {
      return res.status(400).json({
        success: false,
        message: "Chỉ có thể khóa hoặc mở khóa tài khoản người dùng và nhân viên",
      });
    }

    if (user.isLocked !== isLocked) {
      user.isLocked = isLocked;
      user.tokenVersion += 1;
      if (isLocked) {
        user.refreshToken = null;
      }
      await user.save();
    }

    return res.status(200).json({
      success: true,
      message: isLocked ? "Đã khóa tài khoản" : "Đã mở khóa tài khoản",
      data: {
        _id: user._id,
        isLocked: user.isLocked,
      },
    });
  } catch (error) {
    console.error("Cập nhật trạng thái khóa tài khoản thất bại:", error.message);
    return res.status(500).json({
      success: false,
      message: "Không thể cập nhật trạng thái khóa tài khoản",
    });
  }
};

exports.deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    if (req.user && req.user._id.toString() === id) {
      return res.status(400).json({
        success: false,
        message: "Không thể tự xóa tài khoản quản trị của chính bạn",
      });
    }

    const user = await User.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Không tìm thấy người dùng",
      });
    }

    if (user.role === "staff") {
      try {
        await StaffActivation.deleteOne({ email: user.email });
      } catch (error) {
        console.error("Dọn mã kích hoạt Staff đã xóa thất bại:", error.message);
      }
    }

    res.status(200).json({
      success: true,
      message: "Đã xóa tài khoản người dùng thành công",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
