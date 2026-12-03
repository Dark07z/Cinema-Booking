const express = require("express");
const router = express.Router();
const { protect, requireAdmin, requireStaff } = require("../middleware/authMiddleware");

const {
  getBookings,
  getBookingById,
  getBookingByCode,
  createBooking,
  cancelBooking,
  adminCancelBooking,
  deleteBooking,
  confirmCheckIn,
} = require("../controllers/bookingController");

router.post("/", protect, createBooking);

router.get("/code/:code", protect, requireStaff, getBookingByCode);

router.post("/check-in", protect, requireStaff, confirmCheckIn);

router.get("/", protect, requireAdmin, getBookings);

router.get("/:id", protect, getBookingById);

router.put("/:id/cancel", protect, cancelBooking);

router.put("/:id/admin-cancel", protect, requireAdmin, adminCancelBooking);

router.delete("/:id", protect, requireAdmin, deleteBooking);

module.exports = router;
