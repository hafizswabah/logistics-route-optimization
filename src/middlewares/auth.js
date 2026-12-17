import { verifyAccessToken } from "../services/auth.service.js";
import User from "../models/User.model.js";

export async function authenticate(req, res, next) {
  const token = req.headers.authorization?.startsWith("Bearer ") ? req.headers.authorization.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: "Authentication required" });
  try {
    const payload = verifyAccessToken(token);
    const user = await User.findById(payload.sub).select("_id role tokenVersion isActive");
    if (!user || !user.isActive || user.tokenVersion !== payload.ver) return res.status(401).json({ success: false, message: "Token revoked or account inactive" });
    req.user = { id: String(user._id), role: user.role };
    next();
  } catch {
    return res.status(401).json({ success: false, message: "Invalid or expired token" });
  }
}
export const authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ success: false, message: "Insufficient permissions" });
