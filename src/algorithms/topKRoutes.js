import MinHeap from "./minHeap.js";

// Top K individual direct edges by traffic-adjusted travel time.
// O(E log K), O(K) auxiliary memory.
export function getTopFastestRoutes(routes, k = 5) {
  const limit = Math.max(1, Math.min(Number(k) || 5, 100));
  const heap = new MinHeap((a, b) => b.effectiveTime - a.effectiveTime); // max-heap of retained K
  for (const route of routes) {
    if (route.isBlocked || route.isActive === false) continue;
    const item = { route, effectiveTime: Number(route.travelTime) * Number(route.trafficMultiplier ?? 1) };
    if (heap.size < limit) heap.push(item);
    else if (item.effectiveTime < heap.peek().effectiveTime) { heap.pop(); heap.push(item); }
  }
  const result = [];
  while (!heap.isEmpty()) result.push(heap.pop());
  return result.sort((a, b) => a.effectiveTime - b.effectiveTime).map(x => ({ ...x.route.toObject?.() ?? x.route, effectiveTravelTime: x.effectiveTime }));
}
