require("dotenv").config();
const http = require("http");
const app = require("./app");
const connectDB = require("./config/db");
const cron = require("node-cron");
const cleanupExpiredBookings = require("./utils/seatHoldCleanup");
const PORT = process.env.PORT;
const { initSocket } = require("./socket");

connectDB();

const server = http.createServer(app);

const io = initSocket(server, app.allowedOrigins);
console.log("Socket.io Real-Time đã hoạt động");

cron.schedule("* * * * *", cleanupExpiredBookings);
console.log("Scheduled job: Dọn booking hết hạn (mỗi phút)");

server.listen(PORT, () => {
  console.log(`Cinema Backend Server: http://localhost:${PORT}`);
  console.log(`Health check endpoint: http://localhost:${PORT}/api/health`);
});
