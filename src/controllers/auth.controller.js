import { z } from "zod";
import { authService } from "../services/auth.service.js";
import { userRepository } from "../repositories/user.repository.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";

const credentials = z.object({ body: z.object({
  email: z.string().email().max(254), password: z.string().min(8).max(128)
}) });
export const registerSchema = z.object({ body: z.object({
  name: z.string().trim().min(2).max(100), email: z.string().email().max(254),
  password: z.string().min(8).max(128)
}) });
export const loginSchema = credentials;
export const refreshSchema = z.object({ body: z.object({ refreshToken: z.string().min(20) }) });
export const managedUserSchema = z.object({ body: z.object({
  name: z.string().trim().min(2).max(100), email: z.string().email().max(254),
  password: z.string().min(8).max(128), role: z.enum(["ADMIN", "OPERATOR", "VIEWER"])
}) });

export const register = asyncHandler(async (req, res) => res.status(201).json({ success: true, data: await authService.register(req.validated.body) }));
export const login = asyncHandler(async (req, res) => res.json({ success: true, data: await authService.login(req.validated.body) }));
export const refresh = asyncHandler(async (req, res) => res.json({ success: true, data: await authService.refresh(req.validated.body.refreshToken) }));
export const logout = asyncHandler(async (req, res) => { await authService.logout(req.user.id); res.json({ success: true, message: "Logged out; refresh token revoked" }); });
export const createManagedUser = asyncHandler(async (req, res) => res.status(201).json({ success: true, data: await authService.createManagedUser(req.validated.body) }));
export const listUsers = asyncHandler(async (req, res) => res.json({ success: true, data: await userRepository.list() }));
