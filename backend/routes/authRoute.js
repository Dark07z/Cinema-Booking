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
    myMembership,
    myBookings
} = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");

const {
  loginLimiter,
  passwordResetRequestLimiter,
  passwordResetLimiter,
  staffActivationLimiter,
} = require("../middleware/rateLimiter");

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
router.get("/my-bookings", protect, myBookings);
router.get("/my-membership", protect, myMembership);
module.exports = router;