import "dotenv/config";
import mongoose from "mongoose";
import Route from "../src/models/Route.model.js";
if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
await mongoose.connect(process.env.MONGODB_URI);
try {
  const result = await Route.updateMany(
    { $or: [{ effectiveTravelTime: { $exists: false } }, { effectiveTravelTime: null }] },
    [{ $set: { effectiveTravelTime: { $multiply: ["$travelTime", { $ifNull: ["$trafficMultiplier", 1] }] } } }]
  );
  console.log(`Updated ${result.modifiedCount} route records`);
} finally { await mongoose.disconnect(); }
