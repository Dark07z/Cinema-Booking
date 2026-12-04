const express = require("express");
const router = express.Router();
const {
  getMovies,
  getNowShowing,
  getComingSoon,
  getMovieById,
  createMovie,
  bulkImportMovies,
  updateMovie,
  deleteMovie,
} = require("../controllers/movieController");

const { protect, requireAdmin } = require("../middleware/authMiddleware");

// Public
router.get("/", getMovies);
router.get("/now-showing", getNowShowing);
router.get("/coming-soon", getComingSoon);
router.get("/:id", getMovieById);

// Admin
router.post("/bulk-import", protect, requireAdmin, bulkImportMovies);
router.post("/", protect, requireAdmin, createMovie);
router.put("/:id", protect, requireAdmin, updateMovie);
router.delete("/:id", protect, requireAdmin, deleteMovie);

module.exports = router;
