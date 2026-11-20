const express = require("express");
const router = express.Router();
const { protect, requireAdmin } = require("../middleware/authMiddleware");
const {
  getAllShowtimes,
  getShowtimesByMovie,
  getShowtimeById,
  getSeatAvailability,
  createShowtime,
  updateShowtime,
  deleteShowtime,
} = require("../controllers/showtimeController");

// =====================================================
// PUBLIC API
// =====================================================

router.get("/", getAllShowtimes);

router.get("/movies/:movieId/showtimes", getShowtimesByMovie);

router.get("/showtimes/:id", getShowtimeById);

router.get("/showtimes/:id/seats", getSeatAvailability);

// =====================================================
// ADMIN API
// =====================================================

router.post("/showtimes", protect, requireAdmin, createShowtime);

router.put("/showtimes/:id", protect, requireAdmin, updateShowtime);

router.delete("/showtimes/:id", protect, requireAdmin, deleteShowtime);

module.exports = router;
