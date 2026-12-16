import { Server } from "socket.io";
export function initializeSocket(server) {
  const io = new Server(server, {
    cors: { origin: process.env.CLIENT_ORIGIN?.split(",") || "*", methods: ["GET", "POST"] }
  });
  io.on("connection", socket => {
    socket.on("hub:subscribe", hubId => {
      if (typeof hubId === "string" && hubId.length <= 64) socket.join(`hub:${hubId}`);
    });
  });
  return io;
}
