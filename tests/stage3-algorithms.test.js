
import { describe, expect, test } from "@jest/globals";

import {
  findShortestPath,
  calculateEdgeCost
} from "../src/algorithms/dijkstra.js";

import {
  detectCycles
} from "../src/algorithms/cycleDetection.js";

import {
  getTopFastestRoutes
} from "../src/algorithms/topKRoutes.js";

// Test graph
const routes = [
  {
    id: "AB",
    sourceHub: "A",
    destinationHub: "B",
    distance: 10,
    travelTime: 10,
    fuelCost: 5,
    trafficMultiplier: 1
  },
  {
    id: "BC",
    sourceHub: "B",
    destinationHub: "C",
    distance: 10,
    travelTime: 10,
    fuelCost: 5,
    trafficMultiplier: 1
  },
  {
    id: "AC",
    sourceHub: "A",
    destinationHub: "C",
    distance: 30,
    travelTime: 30,
    fuelCost: 15,
    trafficMultiplier: 1
  }
];

describe("STAGE 3 - CORE ALGORITHMS", () => {

  // 1. Weighted cost formula
  test("calculates weighted route cost correctly", () => {
    const cost = calculateEdgeCost(routes[0]);

    expect(cost).toBe(9);
  });

  // 2. Dijkstra shortest path
  test("finds minimum weighted path", () => {
    const result = findShortestPath(routes, "A", "C");

    expect(result.path).toEqual(["A", "B", "C"]);
    expect(result.totalCost).toBe(18);
    expect(result.reachable).toBe(true);
  });

  // 3. Returns unreachable when no route exists
  test("handles unreachable destination", () => {
    const result = findShortestPath(routes, "A", "Z");

    expect(result.reachable).toBe(false);
    expect(result.path).toEqual([]);
    expect(result.totalCost).toBeNull();
  });

  // 4. Same source and destination
  test("handles same source and destination", () => {
    const result = findShortestPath(routes, "A", "A");

    expect(result.reachable).toBe(true);
    expect(result.path).toEqual(["A"]);
    expect(result.totalCost).toBe(0);
  });

  // 5. Blocked routes must be ignored
  test("avoids blocked routes", () => {
    const blockedRoutes = [
      { ...routes[0], isBlocked: true },
      routes[1],
      routes[2]
    ];

    const result = findShortestPath(
      blockedRoutes,
      "A",
      "C"
    );

    expect(result.path).toEqual(["A", "C"]);
    expect(result.routes).toHaveLength(1);
  });

  // 6. Traffic change must change optimal path
  test("recalculates shortest path after traffic changes", () => {
    const normalResult = findShortestPath(
      routes,
      "A",
      "C"
    );

    const updatedRoutes = [
      { ...routes[0], trafficMultiplier: 10 },
      routes[1],
      routes[2]
    ];

    const trafficResult = findShortestPath(
      updatedRoutes,
      "A",
      "C"
    );

    expect(normalResult.path).toEqual(["A", "B", "C"]);
    expect(trafficResult.path).toEqual(["A", "C"]);
  });

  // 7. Traffic multiplier affects edge cost
  test("includes traffic multiplier in effective travel time", () => {
    const route = {
      distance: 10,
      travelTime: 20,
      fuelCost: 5,
      trafficMultiplier: 2
    };

  expect(calculateEdgeCost(route)).toBe(21);
  });

  // 8. DFS cycle detection
  test("detects directed cycles", () => {
    const cyclicRoutes = [
      { sourceHub: "A", destinationHub: "B" },
      { sourceHub: "B", destinationHub: "C" },
      { sourceHub: "C", destinationHub: "A" }
    ];

    expect(detectCycles(cyclicRoutes).sort())
      .toEqual(["A", "B", "C"]);
  });

  // 9. No cycle
  test("returns empty array when no cycle exists", () => {
    const acyclicRoutes = [
      { sourceHub: "A", destinationHub: "B" },
      { sourceHub: "B", destinationHub: "C" },
      { sourceHub: "C", destinationHub: "D" }
    ];

    expect(detectCycles(acyclicRoutes)).toEqual([]);
  });

  // 10. Ignore blocked edges during cycle detection
  test("ignores blocked routes during cycle detection", () => {
    const cyclicRoutes = [
      { sourceHub: "A", destinationHub: "B" },
      { sourceHub: "B", destinationHub: "C" },
      {
        sourceHub: "C",
        destinationHub: "A",
        isBlocked: true
      }
    ];

    expect(detectCycles(cyclicRoutes)).toEqual([]);
  });

  // 11. Top 5 fastest routes
  test("returns exactly five fastest available routes", () => {
    const testRoutes = Array.from(
      { length: 8 },
      (_, i) => ({
        id: `R${i + 1}`,
        sourceHub: `H${i}`,
        destinationHub: `H${i + 1}`,
        distance: 10,
        travelTime: (i + 1) * 10,
        fuelCost: 10,
        trafficMultiplier: 1
      })
    );

    const result = getTopFastestRoutes(testRoutes, 5);

    expect(result).toHaveLength(5);

    expect(
      result.map(route => route.effectiveTravelTime)
    ).toEqual([10, 20, 30, 40, 50]);
  });

  // 12. Top K excludes blocked routes
  test("excludes blocked routes from Top K", () => {
    const testRoutes = [
      { ...routes[0], id: "FAST", travelTime: 5 },
      {
        ...routes[1],
        id: "BLOCKED",
        travelTime: 1,
        isBlocked: true
      },
      { ...routes[2], id: "SLOW", travelTime: 20 }
    ];

    const result = getTopFastestRoutes(testRoutes, 5);

    expect(result.map(route => route.id))
      .not.toContain("BLOCKED");
  });

  // 13. Top K considers traffic
  test("ranks routes using traffic-adjusted travel time", () => {
    const testRoutes = [
      {
        ...routes[0],
        id: "TRAFFIC",
        travelTime: 5,
        trafficMultiplier: 10
      },
      {
        ...routes[1],
        id: "NORMAL",
        travelTime: 20,
        trafficMultiplier: 1
      }
    ];

    const result = getTopFastestRoutes(testRoutes, 2);

    expect(result[0].id).toBe("NORMAL");
    expect(result[0].effectiveTravelTime).toBe(20);
  });

});
