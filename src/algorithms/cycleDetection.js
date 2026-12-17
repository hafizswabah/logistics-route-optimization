// Iterative directed DFS avoids call-stack overflow on large graphs.
export function detectCycles(routes) {
  if (!Array.isArray(routes)) throw new TypeError("routes must be an array");
  const graph = new Map();
  for (const route of routes) {
    if (!route || route.isBlocked || route.isActive === false) continue;
    const from = String(route.sourceHub?._id ?? route.sourceHub);
    const to = String(route.destinationHub?._id ?? route.destinationHub);
    if (!from || !to || from === "undefined" || to === "undefined") throw new TypeError("Each route requires sourceHub and destinationHub");
    if (!graph.has(from)) graph.set(from, []);
    graph.get(from).push(to);
    if (!graph.has(to)) graph.set(to, []);
  }
  const state = new Map(), parent = new Map(), affected = new Set();
  for (const start of graph.keys()) {
    if (state.has(start)) continue;
    state.set(start, 1);
    const stack = [{ node: start, nextIndex: 0 }];
    while (stack.length) {
      const frame = stack[stack.length - 1], neighbors = graph.get(frame.node) ?? [];
      if (frame.nextIndex >= neighbors.length) { state.set(frame.node, 2); stack.pop(); continue; }
      const next = neighbors[frame.nextIndex++];
      if (!state.has(next)) {
        parent.set(next, frame.node); state.set(next, 1); stack.push({ node: next, nextIndex: 0 });
      } else if (state.get(next) === 1) {
        affected.add(next);
        let cursor = frame.node;
        while (cursor !== next && cursor !== undefined) { affected.add(cursor); cursor = parent.get(cursor); }
      }
    }
  }
  return [...affected];
}
