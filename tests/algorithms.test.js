import { describe, expect, test } from "@jest/globals";
import { findShortestPath, calculateEdgeCost } from "../src/algorithms/dijkstra.js";
import { detectCycles } from "../src/algorithms/cycleDetection.js";
import { getTopFastestRoutes } from "../src/algorithms/topKRoutes.js";
const routes = [
  { sourceHub: "A", destinationHub: "B", distance: 10, travelTime: 10, fuelCost: 5, trafficMultiplier: 1 },
  { sourceHub: "B", destinationHub: "C", distance: 10, travelTime: 10, fuelCost: 5, trafficMultiplier: 1 },
  { sourceHub: "A", destinationHub: "C", distance: 100, travelTime: 100, fuelCost: 50, trafficMultiplier: 1 }
];
describe("graph algorithms", () => {
  test("Dijkstra returns minimum weighted path", () => {
    const result = findShortestPath(routes, "A", "C");
    expect(result.path).toEqual(["A", "B", "C"]);
    expect(result.reachable).toBe(true);
  });
  test("blocked and inactive routes are excluded", () => {
    expect(findShortestPath([{ ...routes[0], isBlocked: true }], "A", "B").reachable).toBe(false);
    expect(findShortestPath([{ ...routes[0], isActive: false }], "A", "B").reachable).toBe(false);
  });
  test("same source and destination has zero cost", () => {
    expect(findShortestPath([], "A", "A")).toMatchObject({ path: ["A"], totalCost: 0, reachable: true });
  });
  test("unreachable nodes return a stable result", () => {
    expect(findShortestPath(routes, "Z", "A")).toMatchObject({ path: [], totalCost: null, reachable: false });
  });
  test("rejects invalid edge weights", () => {
    expect(() => calculateEdgeCost({ distance: -1, travelTime: 1, fuelCost: 1 })).toThrow();
    expect(() => findShortestPath([{ ...routes[0], travelTime: Infinity }], "A", "B")).toThrow();
  });
  test("traffic multiplier changes weighted travel-time component", () => {
    expect(calculateEdgeCost({ distance: 10, travelTime: 10, fuelCost: 5, trafficMultiplier: 2 })).toBe(9);
  });
  test("iterative DFS detects directed cycle members", () => {
    expect(detectCycles([
      { sourceHub: "A", destinationHub: "B" },
      { sourceHub: "B", destinationHub: "C" },
      { sourceHub: "C", destinationHub: "A" },
      { sourceHub: "C", destinationHub: "D" }
    ]).sort()).toEqual(["A", "B", "C"]);
  });
  test("DFS handles long chains without recursion", () => {
    const chain = Array.from({ length: 15000 }, (_, i) => ({ sourceHub: `N${i}`, destinationHub: `N${i+1}` }));
    expect(detectCycles(chain)).toEqual([]);
  });
  test("Top K returns globally fastest supplied direct routes", () => {
    expect(getTopFastestRoutes(routes, 2)).toHaveLength(2);
    expect(getTopFastestRoutes(routes, 2)[0].effectiveTravelTime).toBe(10);
  });
  test("Top K rejects invalid k", () => {
    expect(() => getTopFastestRoutes(routes, 0)).toThrow();
  });
});
