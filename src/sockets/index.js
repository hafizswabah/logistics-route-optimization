import { Server } from "socket.io";
import { verifyAccessToken } from "../services/auth.service.js";
import User from "../models/User.model.js";
const allowedOrigins = (process.env.CLIENT_ORIGIN || "").split(",").map(x => x.trim()).filter(Boolean);
export function initializeSocket(server) {
  const io = new Server(server, {
    cors: { origin: allowedOrigins, methods: ["GET", "POST"], credentials: true },
    transports: ["websocket", "polling"]
  });
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers.authorization?.replace(/^Bearer\s+/i, "");
      if (!token) return next(new Error("Authentication required"));
      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub).select("_id role tokenVersion isActive");
      if (!user || !user.isActive || user.tokenVersion !== payload.ver) return next(new Error("Invalid or revoked token"));
      socket.data.user = { id: String(user._id), role: user.role };
      next();
    } catch { next(new Error("Invalid or expired token")); }
  });
  io.on("connection", socket => {
    socket.on("hub:subscribe", (hubId, acknowledge = () => {}) => {
      if (!["ADMIN", "OPERATOR"].includes(socket.data.user.role)) return acknowledge({ success: false, message: "Insufficient permissions" });
      if (typeof hubId !== "string" || !/^[a-f\d]{24}$/i.test(hubId)) return acknowledge({ success: false, message: "Invalid hub ID" });
      socket.join(`hub:${hubId}`);
      acknowledge({ success: true });
    });
    socket.on("hub:unsubscribe", (hubId, acknowledge = () => {}) => {
      if (typeof hubId !== "string" || !/^[a-f\d]{24}$/i.test(hubId)) return acknowledge({ success: false });
      socket.leave(`hub:${hubId}`); acknowledge({ success: true });
    });
  });
  return io;
}
