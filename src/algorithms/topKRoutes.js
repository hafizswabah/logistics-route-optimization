import MinHeap from "./minHeap.js";

// Top K direct routes by traffic-adjusted travel time; O(E log K), O(K) memory.
export function getTopFastestRoutes(routes, k = 5) {
  if (!Array.isArray(routes)) throw new TypeError("routes must be an array");
  const requested = Number(k);
  if (!Number.isInteger(requested) || requested < 1) throw new TypeError("k must be a positive integer");
  const limit = Math.min(requested, 100);
  const heap = new MinHeap((a, b) => b.effectiveTime - a.effectiveTime);
  for (const route of routes) {
    if (!route || route.isBlocked || route.isActive === false) continue;
    const travelTime = Number(route.travelTime), multiplier = Number(route.trafficMultiplier ?? 1);
    if (!Number.isFinite(travelTime) || travelTime < 0 || !Number.isFinite(multiplier) || multiplier < 0.1) continue;
    const item = { route, effectiveTime: travelTime * multiplier };
    if (heap.size < limit) heap.push(item);
    else if (item.effectiveTime < heap.peek().effectiveTime) { heap.pop(); heap.push(item); }
  }
  const result = [];
  while (!heap.isEmpty()) result.push(heap.pop());
  return result.sort((a, b) => a.effectiveTime - b.effectiveTime)
    .map(x => ({ ...(x.route.toObject?.() ?? x.route), effectiveTravelTime: x.effectiveTime }));
}
