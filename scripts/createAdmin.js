import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import User from "../src/models/User.model.js";
const { MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
if (!MONGODB_URI || !ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12) {
  throw new Error("Set MONGODB_URI, ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD (minimum 12 characters)");
}
await mongoose.connect(MONGODB_URI);
try {
  const email = ADMIN_EMAIL.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) throw new Error("Admin email already exists; use the authenticated admin user-management API");
  await User.create({ name: ADMIN_NAME, email, passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12), role: "ADMIN" });
  console.log(`Admin user created: ${email}`);
} finally { await mongoose.disconnect(); }
