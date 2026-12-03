const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Họ tên không được để trống"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email không được để trống"],
      unique: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Định dạng email không hợp lệ"],
    },
    phone: {
      type: String,
      unique: true,
      sparse: true,
      match: [/^(0|\+84)\d{9,10}$/, "Số điện thoại không hợp lệ"],
    },
    password: {
      type: String,
      required: [true, "Mật khẩu là bắt buộc"],
      minlength: [6, "Mật khẩu phải có ít nhất 6 ký tự"],
    },
    avatar: { type: String, default: null },
    dateOfBirth: { type: Date, default: null },
    gender: {
      type: String,
      enum: ["male", "female", "other"], 
      default: null,
    },
    role: {
      type: String,
      enum: ["user", "staff", "admin"],
      default: "user",
    },
    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active",
    },

      isLocked: {
      type: Boolean,
      default: false,
    },
    tokenVersion: { 
      type: Number,
      default: 0,
      min: 0,
    },

    // Membership
    membershipTier: {
      type: String,
      enum: ["member", "silver", "gold", "platinum"],
      default: "member",
    },
    loyaltyPoints: { type: Number, default: 0 },
    totalSpent: { type: Number, default: 0 },

    refreshToken: { type: String, default: null, select: false },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema); 
