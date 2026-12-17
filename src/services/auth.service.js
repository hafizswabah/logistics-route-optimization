import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import jwt from "jsonwebtoken";
import { userRepository } from "../repositories/user.repository.js";
import User from "../models/User.model.js";

const accessSecret = () => {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw Object.assign(new Error("JWT_SECRET must contain at least 32 characters"), { statusCode: 500 });
  return process.env.JWT_SECRET;
};
const refreshSecret = () => {
  if (!process.env.JWT_REFRESH_SECRET || process.env.JWT_REFRESH_SECRET.length < 32) throw Object.assign(new Error("JWT_REFRESH_SECRET must contain at least 32 characters"), { statusCode: 500 });
  return process.env.JWT_REFRESH_SECRET;
};
const hashToken = token => crypto.createHash("sha256").update(token).digest("hex");
const signAccess = user => jwt.sign({ sub: String(user._id), role: user.role, ver: user.tokenVersion }, accessSecret(), { expiresIn: process.env.JWT_ACCESS_TTL || "15m", issuer: "logistics-api", audience: "logistics-client" });
const signRefresh = user => jwt.sign({ sub: String(user._id), ver: user.tokenVersion, typ: "refresh", jti: crypto.randomUUID() }, refreshSecret(), { expiresIn: process.env.JWT_REFRESH_TTL || "7d", issuer: "logistics-api", audience: "logistics-client" });
const safeUser = user => ({ id: String(user._id), name: user.name, email: user.email, role: user.role });

export const authService = {
  async register({ name, email, password }) {
    if (await userRepository.findByEmail(email)) throw Object.assign(new Error("Email is already registered"), { statusCode: 409 });
    const user = await userRepository.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: "VIEWER" });
    return { user: safeUser(user) };
  },
  async login({ email, password }) {
    const user = await userRepository.findByEmail(email);
    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) throw Object.assign(new Error("Invalid email or password"), { statusCode: 401 });
    const accessToken = signAccess(user), refreshToken = signRefresh(user);
    user.refreshTokenHash = hashToken(refreshToken); user.lastLoginAt = new Date();
    await userRepository.save(user);
    return { user: safeUser(user), accessToken, refreshToken, tokenType: "Bearer", expiresIn: process.env.JWT_ACCESS_TTL || "15m" };
  },
  async refresh(token) {
    let payload;
    try { payload = jwt.verify(token, refreshSecret(), { issuer: "logistics-api", audience: "logistics-client" }); }
    catch { throw Object.assign(new Error("Invalid or expired refresh token"), { statusCode: 401 }); }
    if (payload.typ !== "refresh") throw Object.assign(new Error("Invalid refresh token"), { statusCode: 401 });
    const current = await User.findById(payload.sub).select("+refreshTokenHash");
    if (!current || !current.isActive || current.tokenVersion !== payload.ver || !current.refreshTokenHash || current.refreshTokenHash !== hashToken(token)) {
      throw Object.assign(new Error("Refresh token has been revoked or rotated"), { statusCode: 401 });
    }
    const accessToken = signAccess(current), refreshToken = signRefresh(current);
    // Atomic compare-and-set prevents two concurrent refreshes from both succeeding.
    const updated = await User.findOneAndUpdate(
      { _id: current._id, tokenVersion: payload.ver, refreshTokenHash: hashToken(token) },
      { $set: { refreshTokenHash: hashToken(refreshToken) } }, { new: true }
    );
    if (!updated) throw Object.assign(new Error("Refresh token has already been used"), { statusCode: 401 });
    return { user: safeUser(current), accessToken, refreshToken, tokenType: "Bearer", expiresIn: process.env.JWT_ACCESS_TTL || "15m" };
  },
  async logout(userId) {
    await User.updateOne({ _id: userId }, { $set: { refreshTokenHash: null }, $inc: { tokenVersion: 1 } });
  },
  async createManagedUser(data) {
    if (await userRepository.findByEmail(data.email)) throw Object.assign(new Error("Email is already registered"), { statusCode: 409 });
    const user = await userRepository.create({ name: data.name, email: data.email, passwordHash: await bcrypt.hash(data.password, 12), role: data.role });
    return safeUser(user);
  }
};
export function verifyAccessToken(token) {
  return jwt.verify(token, accessSecret(), { issuer: "logistics-api", audience: "logistics-client" });
}
