const express = require("express");
const { protect, requireAdmin } = require("../middleware/authMiddleware");

const {
  getStudios,
  getStudioById,
  createStudio,
  updateStudio,
  deleteStudio,
} = require("../controllers/studioController");

const router = express.Router();

// Public
router.get("/", getStudios);
router.get("/:id", getStudioById);

// Admin
router.post("/", protect, requireAdmin, createStudio);
router.put("/:id", protect, requireAdmin, updateStudio);
router.delete("/:id", protect, requireAdmin, deleteStudio);

module.exports = router;
