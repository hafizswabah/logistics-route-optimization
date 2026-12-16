import MinHeap from "./minHeap.js";

export function calculateEdgeCost(route) {
  // Assessment formula: distance*0.4 + travelTime*0.4 + fuelCost*0.2.
  // Traffic affects travel time only; blocked edges are excluded.
  const effectiveTime = Number(route.travelTime) * Number(route.trafficMultiplier ?? 1);
  return Number(route.distance) * 0.4 + effectiveTime * 0.4 + Number(route.fuelCost) * 0.2;
}

export function buildAdjacencyList(routes) {
  const graph = new Map();
  for (const route of routes) {
    if (route.isBlocked || route.isActive === false) continue;
    const from = String(route.sourceHub?._id ?? route.sourceHub);
    const to = String(route.destinationHub?._id ?? route.destinationHub);
    if (!graph.has(from)) graph.set(from, []);
    graph.get(from).push({ to, route, weight: calculateEdgeCost(route) });
  }
  return graph;
}

export function findShortestPath(routes, source, destination) {
  const start = String(source), target = String(destination);
  const graph = buildAdjacencyList(routes);
  const distances = new Map([[start, 0]]);
  const previous = new Map();
  const heap = new MinHeap((a, b) => a.priority - b.priority);
  heap.push({ node: start, priority: 0 });

  while (!heap.isEmpty()) {
    const current = heap.pop();
    if (current.priority !== distances.get(current.node)) continue;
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
    pathRoutes.unshift(step.route);
    cursor = step.node;
    path.unshift(cursor);
  }
  return { path, routes: pathRoutes, totalCost: Number(distances.get(target).toFixed(4)), reachable: true };
}
