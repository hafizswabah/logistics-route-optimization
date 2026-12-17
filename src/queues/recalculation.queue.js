import { Queue, Worker } from "bullmq";
import { redis } from "../config/redis.js";
import { routeRepository } from "../repositories/route.repository.js";
import { deliveryRepository } from "../repositories/delivery.repository.js";
import { findShortestPath } from "../algorithms/dijkstra.js";
import { eventBus } from "../events/eventBus.js";
import { routeService } from "../services/route.service.js";
export const recalculationQueue = new Queue("delivery-recalculation", { connection: redis });
export function startRecalculationWorker(io) {
  return new Worker("delivery-recalculation", async job => {
    const graphVersion = Number(job.data.graphVersion);
    if (await routeService.getGraphVersion() !== graphVersion) return { stale: true, updated: 0 };
    const routes = await routeRepository.findAllActive();
    let updated = 0, lastId = null, processed = 0;
    const batchSize = 500;
    while (processed < 100000) {
      if (await routeService.getGraphVersion() !== graphVersion) return { stale: true, updated };
      const deliveries = lastId
        ? await deliveryRepository.findPendingAfter(lastId, batchSize)
        : await deliveryRepository.findPending(batchSize);
      if (!deliveries.length) break;
      lastId = deliveries[deliveries.length - 1]._id;
      processed += deliveries.length;
      for (const delivery of deliveries) {
        if (await routeService.getGraphVersion() !== graphVersion) return { stale: true, updated };
        const result = findShortestPath(routes, delivery.sourceHub, delivery.destinationHub);
        if (!result.reachable) continue;
        const saved = await deliveryRepository.updateAssignment(delivery._id, "PENDING", {
          assignedPath: result.path, totalCost: result.totalCost, status: "ASSIGNED", graphVersion
        });
        if (!saved) continue; // Another worker/operator changed it first.
        updated++;
        const payload = { deliveryId: String(delivery._id), path: result.path, totalCost: result.totalCost, graphVersion };
        io.emit("delivery:route-updated", payload);
        for (const hubId of result.path) io.to(`hub:${hubId}`).emit("delivery:route-updated", payload);
      }
      if (deliveries.length < batchSize) break;
    }
    const truncated = processed >= 100000;
    if (truncated && await routeService.getGraphVersion() === graphVersion) {
      await recalculationQueue.add("continue-recalculation", { graphVersion }, {
        jobId: `recalculate-${graphVersion}-continuation-${Date.now()}`,
        attempts: 5, backoff: { type: "exponential", delay: 1000 }
      });
    }
    eventBus.emit("deliveries:recalculated", { updated, graphVersion, processed, truncated });
    return { updated, processed, graphVersion, truncated };
  }, { connection: redis, concurrency: 1, lockDuration: 120000 });
}
