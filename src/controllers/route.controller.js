import { z } from "zod";
import { routeService } from "../services/route.service.js";
import { recalculationQueue } from "../queues/recalculation.queue.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Must be a valid MongoDB ObjectId");
export const createRouteSchema = z.object({ body: z.object({
  sourceHub: objectId, destinationHub: objectId,
  distance: z.number().nonnegative(), travelTime: z.number().nonnegative(),
  fuelCost: z.number().nonnegative(),
  trafficMultiplier: z.number().min(0.1).default(1),
  isBlocked: z.boolean().default(false)
}) });
export const optimizeSchema = z.object({ query: z.object({ source: objectId, destination: objectId }) });
export const trafficSchema = z.object({ body: z.object({
  routeId: objectId, trafficMultiplier: z.number().min(0.1).max(20)
}) });

export const createRoute = asyncHandler(async (req, res) => {
  const route = await routeService.create(req.validated.body);
  res.status(201).json({ success: true, data: route });
});
export const optimizeRoute = asyncHandler(async (req, res) => {
  const { source, destination } = req.validated.query;
  const result = await routeService.optimize(source, destination);
  res.json({ success: true, data: result });
});
export const updateTraffic = asyncHandler(async (req, res) => {
  const { routeId, trafficMultiplier } = req.validated.body;
  const result = await routeService.updateTraffic(routeId, trafficMultiplier);
  if (!result) return res.status(404).json({ success: false, message: "Route not found" });
  await recalculationQueue.add("recalculate-pending-deliveries", { graphVersion: result.graphVersion }, {
    attempts: 3, backoff: { type: "exponential", delay: 1000 },
    removeOnComplete: 100, removeOnFail: 500
  });
  res.json({ success: true, message: "Traffic updated; pending deliveries queued for recalculation", data: result });
});
export const topRoutes = asyncHandler(async (req, res) => {
  res.json({ success: true, data: await routeService.topRoutes(5) });
});
export const findCycles = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { affectedHubs: await routeService.cycles() } });
});
