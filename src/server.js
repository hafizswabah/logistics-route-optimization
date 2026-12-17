import "dotenv/config";
import http from "node:http";
import mongoose from "mongoose";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { initializeSocket } from "./sockets/index.js";
import { startRecalculationWorker, recalculationQueue } from "./queues/recalculation.queue.js";
import { redis } from "./config/redis.js";
const PORT = Number(process.env.PORT || 5000);
const server = http.createServer(app);
let worker;
async function bootstrap() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32 || !process.env.JWT_REFRESH_SECRET || process.env.JWT_REFRESH_SECRET.length < 32) {
    throw new Error("MONGODB_URI, JWT_SECRET and JWT_REFRESH_SECRET (each secret at least 32 chars) are required");
  }
  await connectDatabase();
  const io = initializeSocket(server);
  worker = startRecalculationWorker(io);
  server.listen(PORT, () => console.log(`API listening on port ${PORT}`));
}
bootstrap().catch(error => { console.error("Startup failed:", error); process.exit(1); });
let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  server.close();
  try {
    await worker?.close();
    await recalculationQueue.close();
    await mongoose.disconnect();
    await redis.quit();
  } finally { process.exit(0); }
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
