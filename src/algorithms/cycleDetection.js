// Directed graph DFS using white/gray/black states.
// Returns the hubs in detected back-edge cycles (not merely every visited hub).
export function detectCycles(routes) {
  const graph = new Map();
  for (const route of routes) {
    if (route.isBlocked || route.isActive === false) continue;
    const from = String(route.sourceHub?._id ?? route.sourceHub);
    const to = String(route.destinationHub?._id ?? route.destinationHub);
    if (!graph.has(from)) graph.set(from, []);
    graph.get(from).push(to);
    if (!graph.has(to)) graph.set(to, []);
  }
  const state = new Map(), stack = [], affected = new Set();
  function dfs(node) {
    state.set(node, 1);
    stack.push(node);
    for (const next of graph.get(node) ?? []) {
      if (!state.has(next)) dfs(next);
      else if (state.get(next) === 1) {
        const index = stack.lastIndexOf(next);
        for (const member of stack.slice(index)) affected.add(member);
      }
    }
    stack.pop();
    state.set(node, 2);
  }
  for (const node of graph.keys()) if (!state.has(node)) dfs(node);
  return [...affected];
}
