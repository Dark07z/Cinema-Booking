const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const ForgotPassword = require("../models/ForgotPassword");
const Booking = require("../models/Booking");
const Transaction = require("../models/Transaction");
const { generateRandomNumber } = require("../helpers/generate.helper");
const { sendPasswordResetOtp } = require("../services/emailService");
const { consumeStaffActivationOtp } = require("../services/staffService");

// ==========================================
// YÊU CẦU MÃ ĐẶT LẠI MẬT KHẨU
// ==========================================
exports.requestPasswordReset = async (req, res) => {
  try {
    const body = req.body || {};
    if (typeof body.email !== "string" || !body.email.trim()) {
      return res.status(400).json({ message: "Vui lòng nhập email hợp lệ" });
    }

    const email = body.email.trim().toLowerCase();
    const user = await User.findOne({ email });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "Email này chưa được đăng ký trong hệ thống.",
      });
    }

    const otp = generateRandomNumber(6);
    const resetRequest = await ForgotPassword.findOneAndUpdate(
      { email },
      {
        otp,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000),
        attempts: 0,
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    try {
      await sendPasswordResetOtp(email, otp);
    } catch (error) {
      await ForgotPassword.deleteOne({ _id: resetRequest._id });
      throw error;
    }

    return res.status(200).json({
      success: true,
      message: "Mã OTP đã được gửi đến email của bạn.",
    });
  } catch (error) {
    console.error("Gửi mã đặt lại mật khẩu thất bại:", error.message);
    return res.status(500).json({ success: false, message: "Không thể gửi email khôi phục lúc này. Vui lòng thử lại sau." });
  }
};

// ==========================================
// ĐẶT LẠI MẬT KHẨU BẰNG OTP
// ==========================================
exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword, confirmPassword } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof otp !== "string" ||
      typeof newPassword !== "string" ||
      typeof confirmPassword !== "string"
    ) {
      return res.status(400).json({ message: "Vui lòng điền đầy đủ thông tin" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: "Mã OTP không hợp lệ hoặc đã hết hạn" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Mật khẩu mới phải có ít nhất 6 ký tự" });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "Mật khẩu xác nhận không khớp" });
    }

    const resetRequest = await ForgotPassword.findOne({ email: normalizedEmail });
    if (!resetRequest || resetRequest.expiresAt <= new Date() || resetRequest.attempts >= 5) {
      if (resetRequest) {
        await ForgotPassword.deleteOne({ _id: resetRequest._id });
      }
      return res.status(400).json({ message: "Mã OTP không hợp lệ hoặc đã hết hạn" });
    }

    if (resetRequest.otp !== otp) {
      await ForgotPassword.updateOne(
        { _id: resetRequest._id, attempts: { $lt: 5 } },
        { $inc: { attempts: 1 } }
      );
      await ForgotPassword.deleteOne({ _id: resetRequest._id, attempts: { $gte: 5 } });
      return res.status(400).json({ message: "Mã OTP không hợp lệ hoặc đã hết hạn" });
    }

    const consumedRequest = await ForgotPassword.findOneAndDelete({
      _id: resetRequest._id,
      otp,
      expiresAt: { $gt: new Date() },
      attempts: { $lt: 5 },
    });
    if (!consumedRequest) {
      return res.status(400).json({ message: "Mã OTP không hợp lệ hoặc đã hết hạn" });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(400).json({ message: "Mã OTP không hợp lệ hoặc đã hết hạn" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.refreshToken = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.",
    });
  } catch (error) {
    console.error("Đặt lại mật khẩu thất bại:", error.message);
    return res.status(500).json({ success: false, message: "Đã xảy ra lỗi máy chủ" });
  }
};

// ==========================================
// KÍCH HOẠT TÀI KHOẢN STAFF
// ==========================================
exports.activateStaff = async (req, res) => {
  try {
    const { email, otp, newPassword, confirmPassword } = req.body || {};

    if (
      typeof email !== "string" ||
      typeof otp !== "string" ||
      typeof newPassword !== "string" ||
      typeof confirmPassword !== "string"
    ) {
      return res.status(400).json({ message: "Vui lòng điền đầy đủ thông tin" });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({ message: "Mã OTP không hợp lệ hoặc đã hết hạn" });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Mật khẩu phải có ít nhất 6 ký tự" });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ message: "Mật khẩu xác nhận không khớp" });
    }

    const activation = await consumeStaffActivationOtp(normalizedEmail, otp);
    if (!activation) {
      return res.status(400).json({ message: "Mã OTP không hợp lệ hoặc đã hết hạn" });
    }

    const password = await bcrypt.hash(newPassword, 10);
    const user = await User.findOneAndUpdate(
      { email: normalizedEmail, role: "staff", status: "inactive" },
      {
        $set: {
          password,
          status: "active",
          refreshToken: null,
        },
        $inc: { tokenVersion: 1 },
      },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(400).json({
        message: "Tài khoản Staff không hợp lệ hoặc đã được kích hoạt",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Kích hoạt tài khoản thành công. Vui lòng đăng nhập.",
    });
  } catch (error) {
    console.error("Kích hoạt tài khoản Staff thất bại:", error.message);
    return res.status(500).json({ success: false, message: "Đã xảy ra lỗi máy chủ" });
  }
};


exports.register = async (req, res) => {
  try {
    const { name, email, phone, password, confirmPassword } = req.body;
    const normalizedEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!name || !normalizedEmail || !password || !confirmPassword) {
      return res.status(400).json({ message: "Vui lòng điền đầy đủ tất cả các trường" });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Mật khẩu và xác nhận mật khẩu không khớp" });
    }

    const userExists = await User.findOne({ email: normalizedEmail });
    if (userExists) {
      return res.status(409).json({ message: "Email này đã được đăng ký" });
    }

    if (phone) {
      const phoneExists = await User.findOne({ phone });
      if (phoneExists) {
        return res.status(409).json({ message: "Số điện thoại này đã được sử dụng" });
      }
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email: normalizedEmail,
      phone: phone || undefined,
      password: hashedPassword,
      role: "user",
    });

    res.status(201).json({
      success: true,
      message: "Đăng ký tài khoản thành công",
      user: { 
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        membershipTier: user.membershipTier,
      },
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({ success: false, message: messages.join(", ") });
    }

    res.status(500).json({ success: false, message: "Đã xảy ra lỗi máy chủ", error: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";

    if (!normalizedEmail || typeof password !== "string" || !password) { 
      return res.status(400).json({ message: "Email và mật khẩu là bắt buộc" });
    }

    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }

    const isPasswordMatch = await bcrypt.compare(String(password), user.password);
    if (!isPasswordMatch) {
      return res.status(401).json({ message: "Mật khẩu không chính xác" });
    }
    if (user.status !== "active") {
      return res.status(403).json({
        success: false,
        message: "Tài khoản chưa được kích hoạt. Vui lòng kiểm tra email để thiết lập mật khẩu.",
      });
    }

    const accessToken = jwt.sign(
      { id: user._id, role: user.role, tokenVersion: user.tokenVersion },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || "1d" }
    );

    const refreshToken = jwt.sign(
      { id: user._id },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRE || "7d" }
    );

    user.refreshToken = refreshToken;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Đăng nhập thành công",
      accessToken,
      refreshToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        membershipTier: user.membershipTier,
        loyaltyPoints: user.loyaltyPoints,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Đã xảy ra lỗi máy chủ", error: error.message });
  }
};


// ==========================================
// LÀM MỚI TOKEN (REFRESH TOKEN)
// ==========================================
exports.refreshToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ message: "Refresh token là bắt buộc" });
    }

    // Verify refresh token
    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET); 
    } catch (err) {
      return res.status(401).json({ message: "Refresh token không hợp lệ hoặc đã hết hạn" });
    }

    // Kiểm tra refresh token có khớp với DB không
    const user = await User.findById(decoded.id).select("+refreshToken");
    if (
      !user ||
      user.status !== "active" ||
      user.refreshToken !== refreshToken
    ) {
      return res.status(401).json({ message: "Refresh token không hợp lệ" });
    }

    // Tạo cặp token mới
    const newAccessToken = jwt.sign(
      { id: user._id, role: user.role, tokenVersion: user.tokenVersion },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRE || "1d" }
    );

    const newRefreshToken = jwt.sign(
      { id: user._id },
      process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_REFRESH_EXPIRE || "7d" }
    );

    // Cập nhật refresh token mới trong DB
    user.refreshToken = newRefreshToken;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Làm mới token thành công",
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Đã xảy ra lỗi máy chủ", error: error.message });
  }
};

// ==========================================
// ĐĂNG XUẤT (LOGOUT)
// ==========================================
exports.logout = async (req, res) => {
  try {
    // Xóa refresh token trong DB
    if (req.user) {
      await User.findByIdAndUpdate(req.user.id, { refreshToken: null });
    }

    res.status(200).json({
      success: true,
      message: "Đăng xuất thành công",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Đã xảy ra lỗi máy chủ", error: error.message });
  }
};


// ==========================================
// LẤY THÔNG TIN NGƯỜI DÙNG HIỆN TẠI (GET ME)
// ==========================================
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password -refreshToken");

    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }

    res.status(200).json({ success: true, user });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Đã xảy ra lỗi máy chủ",
      error: error.message,
    });
  }
};

// ==========================================
// CẬP NHẬT HỒ SƠ CÁ NHÂN (UPDATE PROFILE)
// ==========================================
exports.updateProfile = async (req, res) => {
  try {
    const allowedFields = ["name", "phone", "dateOfBirth", "gender", "avatar"];
    const updateData = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updateData[field] = req.body[field];
      }
    }

    // Kiểm tra SĐT trùng (nếu thay đổi)
    if (updateData.phone) {
      const phoneExists = await User.findOne({
        phone: updateData.phone,
        _id: { $ne: req.user.id },
      });
      if (phoneExists) {
        return res.status(409).json({ message: "Số điện thoại này đã được sử dụng" });
      }
    }

    const user = await User.findByIdAndUpdate(req.user.id, updateData, {
      new: true,
      runValidators: true,
    }).select("-password -refreshToken");

    res.status(200).json({
      success: true,
      message: "Cập nhật hồ sơ thành công",
      user,
    });
  } catch (error) {
    if (error.name === "ValidationError") {
      const messages = Object.values(error.errors).map((val) => val.message);
      return res.status(400).json({ success: false, message: messages.join(", ") });
    }
    res.status(500).json({ success: false, message: "Đã xảy ra lỗi máy chủ", error: error.message });
  }
};

// ==========================================
// ĐỔI MẬT KHẨU (CHANGE PASSWORD)
// ==========================================
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmNewPassword } = req.body;

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      return res.status(400).json({ message: "Vui lòng điền đầy đủ tất cả các trường" });
    }

    if (newPassword !== confirmNewPassword) {
      return res.status(400).json({ message: "Mật khẩu mới và xác nhận không khớp" });
    }

    if (newPassword.length < 6) {
      return res.status(400).json({ message: "Mật khẩu mới phải có ít nhất 6 ký tự" });
    }

    // Lấy user kèm password
    const user = await User.findById(req.user.id);

    // Kiểm tra mật khẩu hiện tại
    const isMatch = await bcrypt.compare(String(currentPassword), user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Mật khẩu hiện tại không chính xác" });
    }

    // Mã hóa mật khẩu mới
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.status(200).json({
      success: true,
      message: "Đổi mật khẩu thành công",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Đã xảy ra lỗi máy chủ", error: error.message });
  }
};


// ==========================================
// LỊCH SỬ ĐẶT VÉ CỦA TÔI (MY BOOKINGS)
// ==========================================
exports.myBookings = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;

    const query = { userId: new mongoose.Types.ObjectId(req.user.id) };
    if (status) {
      query.status = status;
    }

    const pageNumber = Math.max(1, parseInt(page, 10) || 1);
    const limitNumber = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNumber - 1) * limitNumber;

    const [result] = await Booking.aggregate([
      { $match: query },
      {
        $lookup: {
          from: Transaction.collection.name,
          let: { bookingId: "$_id" },
          pipeline: [
            {
              $match: {
                status: "success",
                $expr: { $eq: ["$bookingId", "$$bookingId"] },
              },
            },
            { $sort: { paymentDate: -1, createdAt: -1 } },
            { $limit: 1 },
            { $project: { _id: 0, paymentDate: 1, createdAt: 1 } },
          ],
          as: "successfulPayment",
        },
      },
      {
        $addFields: {
          paymentSortAt: {
            $ifNull: [
              { $arrayElemAt: ["$successfulPayment.paymentDate", 0] },
              { $arrayElemAt: ["$successfulPayment.createdAt", 0] },
              "$createdAt",
            ],
          },
        },
      },
      { $sort: { paymentSortAt: -1, createdAt: -1, _id: -1 } },
      {
        $facet: {
          data: [
            { $skip: skip },
            { $limit: limitNumber },
            { $project: { successfulPayment: 0, paymentSortAt: 0 } },
          ],
          metadata: [{ $count: "totalItems" }],
        },
      },
    ]);
    const bookings = await Booking.populate(result?.data || [], {
      path: "showtimeId",
      populate: [
        { path: "movieId", select: "title poster ageRating duration" },
        { path: "studioId", select: "name screenType" },
        { path: "bioskopId", select: "name address" },
      ],
    });
    const totalItems = result?.metadata[0]?.totalItems || 0;

    res.status(200).json({
      success: true,
      data: bookings,
      page: pageNumber,
      limit: limitNumber,
      totalItems,
      totalPages: Math.ceil(totalItems / limitNumber),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Đã xảy ra lỗi máy chủ", error: error.message });
  }
};


// ==========================================
// THÔNG TIN THẺ THÀNH VIÊN (MY MEMBERSHIP)
// ==========================================
exports.myMembership = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "name email phone membershipTier loyaltyPoints totalSpent createdAt"
    );

    if (!user) {
      return res.status(404).json({ message: "Không tìm thấy người dùng" });
    }

    // Tính hạng tiếp theo và số tiền cần chi
    const tiers = {
      member: { next: "silver", required: 2000000 },
      silver: { next: "gold", required: 5000000 },
      gold: { next: "platinum", required: 10000000 },
      platinum: { next: null, required: null },
    };

    const currentTier = tiers[user.membershipTier] || tiers.member;
    const nextTierInfo = currentTier.next
      ? {
          nextTier: currentTier.next,
          amountNeeded: Math.max(0, currentTier.required - user.totalSpent),
        }
      : { nextTier: null, amountNeeded: 0 };

    res.status(200).json({
      success: true,
      membership: {
        name: user.name,
        email: user.email,
        phone: user.phone,
        tier: user.membershipTier,
        loyaltyPoints: user.loyaltyPoints,
        totalSpent: user.totalSpent,
        memberSince: user.createdAt,
        ...nextTierInfo,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Đã xảy ra lỗi máy chủ", error: error.message });
  }
};