import { io } from "socket.io-client";

// When deployed behind QinPanel/Nginx routing `/api/` to the Node backend (or Vite dev proxy),
// routing Socket.IO under `/api/socket.io` lets REST API and WebSockets share the same `/api/` route.
const SERVER_URL =
  import.meta.env.VITE_SERVER_URL ||
  (typeof window !== "undefined" ? window.location.origin : "http://localhost:4000");

const SOCKET_PATH = import.meta.env.VITE_SOCKET_PATH || "/api/socket.io";

export const socket = io(SERVER_URL, {
  path: SOCKET_PATH,
  autoConnect: false,
  reconnection: true,
  reconnectionAttempts: 8,
  reconnectionDelay: 1000,
  transports: ["polling", "websocket"],
});
