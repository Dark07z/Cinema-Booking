const express = require("express");
const router = express.Router();
const { protect, requireAdmin } = require("../middleware/authMiddleware");
const { seatLockLimiter } = require("../middleware/rateLimiter");

const {
  getAllSeats,
  getSeatById,
  getSeatsByStudio,
  createSeat,
  generateSeats,
  updateSeat,
  deleteSeat,
  deleteAllSeatsByStudio,
  lockSeats,
  unlockSeats
} = require("../controllers/seatController");

router.get("/studio/:studioId", getSeatsByStudio);

router.post("/lock", protect, seatLockLimiter, lockSeats);
router.post("/unlock", protect, seatLockLimiter, unlockSeats);

router.get("/", protect, requireAdmin, getAllSeats);

router.get("/:id", getSeatById);

router.post("/", protect, requireAdmin, createSeat);

router.post("/generate", protect, requireAdmin, generateSeats);

router.put("/:id", protect, requireAdmin, updateSeat);

router.delete("/studio/:studioId", protect, requireAdmin, deleteAllSeatsByStudio);

router.delete("/:id", protect, requireAdmin, deleteSeat);

module.exports = router;
