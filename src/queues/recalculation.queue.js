import { Queue, Worker } from "bullmq";
import { redis } from "../config/redis.js";
import { routeRepository } from "../repositories/route.repository.js";
import { deliveryRepository } from "../repositories/delivery.repository.js";
import { findShortestPath } from "../algorithms/dijkstra.js";
import { eventBus } from "../events/eventBus.js";

export const recalculationQueue = new Queue("delivery-recalculation", { connection: redis });

export function startRecalculationWorker(io) {
  return new Worker("delivery-recalculation", async job => {
    const routes = await routeRepository.findAllActive();
    const deliveries = await deliveryRepository.findPending();
    let updated = 0;
    for (const delivery of deliveries) {
      const result = findShortestPath(routes, delivery.sourceHub, delivery.destinationHub);
      if (!result.reachable) continue;
      await deliveryRepository.updateAssignment(delivery._id, {
        assignedPath: result.path, totalCost: result.totalCost, status: "ASSIGNED",
        graphVersion: job.data.graphVersion
      });
      updated++;
      io.emit("delivery:route-updated", { deliveryId: String(delivery._id), ...result, graphVersion: job.data.graphVersion });
    }
    eventBus.emit("deliveries:recalculated", { updated, graphVersion: job.data.graphVersion });
    return { updated };
  }, { connection: redis, concurrency: 2 });
}
