const { Server } = require("socket.io");

let io = null;

function initSocket(httpServer, allowedOrigins = []) {
  io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          if (
            process.env.NODE_ENV !== "production" &&
            (origin.startsWith("http://localhost:") || origin.startsWith("http://127.0.0.1:"))
          ) {
            return callback(null, true);
          }
          callback(new Error("CORS policy violation on Socket.io"));
        }
      },
      credentials: true,
      methods: ["GET", "POST"],
    },
    transports: ["websocket", "polling"],
  });

  io.on("connection", (socket) => {
    socket.on("join_showtime", (showtimeId) => {
      if (!showtimeId) return;
      const room = `showtime_${showtimeId}`;
      socket.join(room);
    });

    socket.on("leave_showtime", (showtimeId) => {
      if (!showtimeId) return;
      const room = `showtime_${showtimeId}`;
      socket.leave(room);
    });

    socket.on("disconnect", () => {
    });
  });

  return io;
}

function getIO() {
  return io;
}

function emitSeatUpdate(showtimeId, payload) {
  if (!io || !showtimeId) return;
  const room = `showtime_${showtimeId}`;
  io.to(room).emit("seat_updated", {
    ...payload,
    timestamp: new Date().toISOString(),
  });
}

module.exports = {
  initSocket,
  getIO,
  emitSeatUpdate,
};
