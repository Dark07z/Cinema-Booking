import { io } from 'socket.io-client';

const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL ||
  (import.meta.env.DEV ? 'http://localhost:5000' : window.location.origin);

let socket = null;

/**
 * Lấy hoặc khởi tạo instance Socket.io client kết nối đến Backend
 */
export function getSocket() {
  if (!socket) {
    socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      console.log('[Socket.io] Đã kết nối:', socket.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('[Socket.io] Ngắt kết nối:', reason);
    });
  }
  return socket;
}
