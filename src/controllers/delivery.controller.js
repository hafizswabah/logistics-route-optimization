import { z } from "zod";
import { deliveryRepository } from "../repositories/delivery.repository.js";
import { asyncHandler } from "../middlewares/asyncHandler.js";
const objectId = z.string().regex(/^[a-f\d]{24}$/i);
const transitions = { PENDING: ["ASSIGNED", "CANCELLED"], ASSIGNED: ["IN_TRANSIT", "CANCELLED"], IN_TRANSIT: ["DELIVERED"], DELIVERED: [], CANCELLED: [] };
export const statusSchema = z.object({ params: z.object({ id: objectId }), body: z.object({ status: z.enum(["ASSIGNED", "IN_TRANSIT", "DELIVERED", "CANCELLED"]) }) });
export const updateDeliveryStatus = asyncHandler(async (req, res) => {
  const { id } = req.validated.params, nextStatus = req.validated.body.status;
  // Compare-and-set by current status: retries/racing requests cannot skip or overwrite transitions.
  const candidates = Object.entries(transitions).filter(([, allowed]) => allowed.includes(nextStatus)).map(([current]) => current);
  for (const current of candidates) {
    const updated = await deliveryRepository.transition(id, current, nextStatus);
    if (updated) return res.json({ success: true, data: updated });
  }
  res.status(409).json({ success: false, message: "Delivery not found or requested status transition is not allowed" });
});
