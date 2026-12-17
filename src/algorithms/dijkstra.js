import MinHeap from "./minHeap.js";

function idOf(value) { return String(value?._id ?? value ?? ""); }
function finiteNonNegative(value, field) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) throw new TypeError(`${field} must be a finite non-negative number`);
  return n;
}
export function calculateEdgeCost(route) {
  const distance = finiteNonNegative(route.distance, "distance");
  const travelTime = finiteNonNegative(route.travelTime, "travelTime");
  const fuelCost = finiteNonNegative(route.fuelCost, "fuelCost");
  const multiplier = Number(route.trafficMultiplier ?? 1);
  if (!Number.isFinite(multiplier) || multiplier < 0.1) throw new TypeError("trafficMultiplier must be finite and at least 0.1");
  const cost = distance * 0.4 + travelTime * multiplier * 0.4 + fuelCost * 0.2;
  if (!Number.isFinite(cost)) throw new TypeError("Calculated edge cost is not finite");
  return cost;
}
export function buildAdjacencyList(routes) {
  if (!Array.isArray(routes)) throw new TypeError("routes must be an array");
  const graph = new Map();
  for (const route of routes) {
    if (!route || route.isBlocked || route.isActive === false) continue;
    const from = idOf(route.sourceHub), to = idOf(route.destinationHub);
    if (!from || !to || from === "undefined" || to === "undefined") throw new TypeError("Each route requires sourceHub and destinationHub");
    const weight = calculateEdgeCost(route);
    if (!graph.has(from)) graph.set(from, []);
    graph.get(from).push({ to, route, weight });
  }
  return graph;
}
export function findShortestPath(routes, source, destination) {
  if (source == null || destination == null || !String(source) || !String(destination)) throw new TypeError("source and destination are required");
  const start = idOf(source), target = idOf(destination);
  if (start === target) return { path: [start], routes: [], totalCost: 0, reachable: true };
  const graph = buildAdjacencyList(routes);
  const distances = new Map([[start, 0]]), previous = new Map();
  const heap = new MinHeap((a, b) => a.priority - b.priority);
  heap.push({ node: start, priority: 0 });
  while (!heap.isEmpty()) {
    const current = heap.pop();
    if (current.priority > distances.get(current.node)) continue;
    if (current.node === target) break;
    for (const edge of graph.get(current.node) ?? []) {
      const nextCost = current.priority + edge.weight;
      if (nextCost < (distances.get(edge.to) ?? Infinity)) {
        distances.set(edge.to, nextCost);
        previous.set(edge.to, { node: current.node, route: edge.route });
        heap.push({ node: edge.to, priority: nextCost });
      }
    }
  }
  if (!distances.has(target)) return { path: [], routes: [], totalCost: null, reachable: false };
  const path = [target], pathRoutes = [];
  let cursor = target;
  while (cursor !== start) {
    const step = previous.get(cursor);
    if (!step) return { path: [], routes: [], totalCost: null, reachable: false };
    pathRoutes.unshift(step.route); cursor = step.node; path.unshift(cursor);
  }
  return { path, routes: pathRoutes, totalCost: Number(distances.get(target).toFixed(4)), reachable: true };
}
