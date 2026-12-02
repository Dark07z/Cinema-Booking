const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const { generalLimiter, authLimiter, bookingLimiter } = require("./middleware/rateLimiter");
const authRoutes = require("./routes/authRoute");
const locationRoutes = require("./routes/locationRoutes");
const bioskopRoutes = require("./routes/bioskopRoutes");
const studioRoutes = require("./routes/studioRoutes");
const seatRoutes = require("./routes/seatRoutes");
const movieRoutes = require("./routes/movieRoutes");
const showtimeRoutes = require("./routes/showtimeRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const transactionRoutes = require("./routes/transactionRoutes");
const adminRoutes = require("./routes/adminRoutes");

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || process.env.CLIENT_URL || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.allowedOrigins = allowedOrigins;

app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true,
  })
);
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Cinema API chạy thành công",
    timestamp: new Date().toISOString(),
  });
});
app.use("/api/", generalLimiter); 
app.use("/api/auth", authLimiter, authRoutes);

app.use("/api/locations", locationRoutes);
app.use("/api/bioskops", bioskopRoutes);
app.use("/api/studios", studioRoutes);
app.use("/api/seats", seatRoutes);
app.use("/api/movies", movieRoutes);
app.use("/api/showtimes", showtimeRoutes);
app.use("/api/bookings", bookingLimiter, bookingRoutes);
app.use("/api/payment", paymentRoutes);
app.use("/api/transactions", transactionRoutes);
app.use("/api/admin", adminRoutes);

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Endpoint không tồn tại trên hệ thống",
  });
});

app.use((err, req, res, next) => {
  console.error("Server Error:", err.stack);
  res.status(500).json({
    success: false,
    message: "Đã xảy ra lỗi trên máy chủ",
    error: process.env.NODE_ENV === "development" ? err.message : undefined,
  });
});

module.exports = app;
