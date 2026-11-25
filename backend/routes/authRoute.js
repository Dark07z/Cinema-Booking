const express = require("express");
const router = express.Router();
const { 
    register,
    login,
    refreshToken,
    logout,
    getMe,
    requestPasswordReset,
    resetPassword,
    activateStaff,
    updateProfile,
    changePassword,
    myMembership

} = require("../controllers/authController");
const rateLimit = require("express-rate-limit");
const { protect } = require("../middleware/authMiddleware");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5, 
  message: {
    message: "Quá nhiều lần thử đăng nhập, vui lòng thử lại sau 15 phút",
  },
});

const passwordResetRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: { message: "Bạn đã yêu cầu quá nhiều mã. Vui lòng thử lại sau 15 phút." },
});

const passwordResetLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau 15 phút." },
});

const staffActivationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: "Bạn đã thử quá nhiều lần. Vui lòng thử lại sau 15 phút." },
});

router.post("/register", register);
router.post("/login", loginLimiter, login); 
router.post("/refresh-token", refreshToken);
router.post("/forgot-password", passwordResetRequestLimiter, requestPasswordReset);
router.post("/reset-password", passwordResetLimiter, resetPassword);
router.post("/activate-staff", staffActivationLimiter, activateStaff);

router.get("/me", protect, getMe);
router.post("/logout", protect, logout);
router.put("/update-profile", protect, updateProfile);
router.put("/change-password", protect, changePassword);
router.get("/my-membership", protect, myMembership);
module.exports = router;