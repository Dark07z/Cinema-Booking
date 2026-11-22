const express = require("express");
const router = express.Router();
const { protect, requireAdmin } = require("../middleware/authMiddleware");
const {
  getAllLocations,
  getLocationById,
  createLocation,
  updateLocation,
  deleteLocation,
} = require("../controllers/locationController");

router.get("/", getAllLocations);

router.get("/:id", getLocationById);

router.post("/", protect, requireAdmin, createLocation);

router.put("/:id", protect, requireAdmin, updateLocation);

router.delete("/:id", protect, requireAdmin, deleteLocation);

module.exports = router;
