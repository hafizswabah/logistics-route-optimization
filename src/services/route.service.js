import { routeRepository } from "../repositories/route.repository.js";
import { hubRepository } from "../repositories/hub.repository.js";
import { findShortestPath } from "../algorithms/dijkstra.js";
import { detectCycles } from "../algorithms/cycleDetection.js";
import { getTopFastestRoutes } from "../algorithms/topKRoutes.js";
import { redis } from "../config/redis.js";
const GRAPH_VERSION_KEY = "graph:version";
async function bumpGraphVersion() {
  const version = await redis.incr(GRAPH_VERSION_KEY);
  // Versioned keys naturally expire; also remove legacy key if present.
  await redis.del("graph:routes");
  return version;
}
export const routeService = {
  async create(data) {
    if (String(data.sourceHub) === String(data.destinationHub)) throw Object.assign(new Error("A route cannot connect a hub to itself"), { statusCode: 400 });
    const count = await hubRepository.findExistingActive([data.sourceHub, data.destinationHub]);
    if (count !== 2) throw Object.assign(new Error("Both source and destination hubs must exist and be active"), { statusCode: 400 });
    const route = await routeRepository.create(data);
    const graphVersion = await bumpGraphVersion();
    return { route, graphVersion };
  },
  async optimize(source, destination) {
    const version = Number(await redis.get(GRAPH_VERSION_KEY) || 0);
    const key = `graph:routes:v${version}`;
    let routes = await redis.get(key);
    if (routes) routes = JSON.parse(routes);
    else {
      routes = await routeRepository.findAllActive();
      await redis.set(key, JSON.stringify(routes), "EX", 60);
    }
    return { ...findShortestPath(routes, source, destination), graphVersion: version };
  },
  async updateTraffic(routeId, multiplier) {
    const route = await routeRepository.updateTraffic(routeId, multiplier);
    if (!route) return null;
    return { route, graphVersion: await bumpGraphVersion() };
  },
  async updateBlocked(routeId, isBlocked) {
    const route = await routeRepository.updateBlocked(routeId, isBlocked);
    if (!route) return null;
    return { route, graphVersion: await bumpGraphVersion() };
  },
  async cycles() { return detectCycles(await routeRepository.findAllActive()); },
  async topRoutes(k = 5) { return routeRepository.topFastest(k); },
  async getGraphVersion() { return Number(await redis.get(GRAPH_VERSION_KEY) || 0); }
};
