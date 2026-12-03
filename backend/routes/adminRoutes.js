const express = require("express");
const router = express.Router();

const adminController = require("../controllers/adminController");
const { protect, requireAdmin } = require("../middleware/authMiddleware");

router.get("/dashboard", protect, requireAdmin, adminController.getDashboard);

router.get(
  "/booking-summary",
  protect,
  requireAdmin,
  adminController.getBookingSummary
);

router.get("/report", protect, requireAdmin, adminController.getReport);

router.post("/staff", protect, requireAdmin, adminController.createStaff);
router.post(
  "/staff/:id/resend-activation",
  protect,
  requireAdmin,
  adminController.resendStaffActivation
);
router.get("/users", protect, requireAdmin, adminController.getAllUsers);
router.put("/users/:id/role", protect, requireAdmin, adminController.updateUserRole);
router.put("/users/:id/points", protect, requireAdmin, adminController.updateUserPoints);
router.put("/users/:id/lock", protect, requireAdmin, adminController.setUserLock);
router.delete("/users/:id", protect, requireAdmin, adminController.deleteUser);

module.exports = router;
