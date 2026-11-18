const User = require("../models/User");
const bcrypt = require("bcryptjs");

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