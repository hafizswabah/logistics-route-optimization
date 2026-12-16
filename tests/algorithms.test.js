import { describe, expect, test } from "@jest/globals";
import { findShortestPath } from "../src/algorithms/dijkstra.js";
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
  test("blocked routes are excluded", () => {
    const result = findShortestPath([{ ...routes[0], isBlocked: true }], "A", "B");
    expect(result.reachable).toBe(false);
  });
  test("DFS detects directed cycle members", () => {
    expect(detectCycles([
      { sourceHub: "A", destinationHub: "B" },
      { sourceHub: "B", destinationHub: "C" },
      { sourceHub: "C", destinationHub: "A" }
    ]).sort()).toEqual(["A", "B", "C"]);
  });
  test("Top K returns fastest direct routes", () => {
    expect(getTopFastestRoutes(routes, 2)).toHaveLength(2);
  });
});
