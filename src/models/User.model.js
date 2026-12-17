import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ["ADMIN", "OPERATOR", "VIEWER"], default: "VIEWER", index: true },
  refreshTokenHash: { type: String, select: false, default: null },
  tokenVersion: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true, index: true },
  lastLoginAt: { type: Date, default: null }
}, { timestamps: true });
userSchema.index({ email: 1 }, { unique: true });
export default mongoose.model("User", userSchema);
