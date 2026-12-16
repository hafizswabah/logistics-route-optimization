import { Router } from "express";
import { z } from "zod";
import { validate } from "../middlewares/validate.js";
import { authenticate, authorize } from "../middlewares/auth.js";
import { createRoute, createRouteSchema, optimizeRoute, optimizeSchema, updateTraffic, trafficSchema, topRoutes, findCycles } from "../controllers/route.controller.js";

const router = Router();



router.get("/health", (req, res) => {
    res.json({
        success: true,
        status: "healthy", timestamp: new Date().toISOString()
    })
});
router.post("/routes", authenticate, authorize("ADMIN", "OPERATOR"), validate(createRouteSchema), createRoute);
router.get("/optimize", authenticate, validate(optimizeSchema), optimizeRoute);
router.post("/traffic/update", authenticate, authorize("ADMIN", "OPERATOR"), validate(trafficSchema), updateTraffic);
router.get("/analytics/top-routes", authenticate, topRoutes);
router.get("/analytics/cycles", authenticate, authorize("ADMIN", "OPERATOR"), findCycles);
export default router;
