import { routeRepository } from "../repositories/route.repository.js";
import { findShortestPath } from "../algorithms/dijkstra.js";
import { detectCycles } from "../algorithms/cycleDetection.js";
import { getTopFastestRoutes } from "../algorithms/topKRoutes.js";
import { redis } from "../config/redis.js";

const GRAPH_VERSION_KEY = "graph:version";
export const routeService = {
  async create(data) {
    const route = await routeRepository.create(data);
    await redis.incr(GRAPH_VERSION_KEY);
    await redis.del("graph:routes");
    return route;
  },
  async optimize(source, destination) {
    const version = await redis.get(GRAPH_VERSION_KEY) || "0";
    const key = `graph:routes:v${version}`;
    let routes = await redis.get(key);
    if (routes) routes = JSON.parse(routes);
    else {
      routes = await routeRepository.findAllActive();
      await redis.set(key, JSON.stringify(routes), "EX", 60);
    }
    return { ...findShortestPath(routes, source, destination), graphVersion: Number(version) };
  },
  async updateTraffic(routeId, multiplier) {
    const route = await routeRepository.updateTraffic(routeId, multiplier);
    if (!route) return null;
    const version = await redis.incr(GRAPH_VERSION_KEY);
    await redis.del("graph:routes");
    return { route, graphVersion: version };
  },
  async updateBlocked(routeId, isBlocked) {
    const route = await routeRepository.updateBlocked(routeId, isBlocked);
    if (!route) return null;
    const version = await redis.incr(GRAPH_VERSION_KEY);
    await redis.del("graph:routes");
    return { route, graphVersion: version };
  },
  async cycles() { return detectCycles(await routeRepository.findAllActive()); },
  async topRoutes(k = 5) { return getTopFastestRoutes(await routeRepository.topCandidates(), k); }
};
