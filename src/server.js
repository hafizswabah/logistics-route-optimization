import "dotenv/config";
import http from "node:http";
import app from "./app.js";
import { connectDatabase } from "./config/database.js";
import { initializeSocket } from "./sockets/index.js";
import { startRecalculationWorker } from "./queues/recalculation.queue.js";
import { redis } from "./config/redis.js";

const PORT = Number(process.env.PORT || 5000);
const server = http.createServer(app);

async function bootstrap() {
  if (!process.env.MONGODB_URI || !process.env.JWT_SECRET) throw new Error("MONGODB_URI and JWT_SECRET are required");
  await connectDatabase();
  const io = initializeSocket(server);
  startRecalculationWorker(io);
  server.listen(PORT, () => console.log(`API listening on port ${PORT}`));
}
bootstrap().catch(error => { console.error("Startup failed:", error); process.exit(1); });

async function shutdown() {
  server.close();
  await redis.quit();
  process.exit(0);
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
