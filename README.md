# Logistics Route Optimization System (JavaScript)

A modular Node.js/Express/MongoDB implementation of the supplied technical assessment. It uses modern JavaScript ES Modules; **no TypeScript or compilation step is required**.

## Requirements covered

- Hub, Route and Delivery Mongoose models with indexes.
- Dijkstra shortest path using a binary min-heap and the assessment's weighted formula.
- Blocked-route exclusion and traffic-adjusted travel time.
- DFS directed-cycle detection, returning hubs participating in detected cycles.
- Top 5 fastest direct routes using a bounded heap.
- Required REST endpoints: `POST /api/routes`, `GET /api/optimize`, `POST /api/traffic/update`, `GET /api/analytics/top-routes`, `GET /api/health`.
- MVC-style controllers, services, repositories, validation and global error handling.
- Redis graph snapshot cache/version key and BullMQ pending-delivery recalculation.
- Socket.IO delivery route update notifications.
- JWT authentication, role authorization, rate limiting, Helmet and Mongo sanitization.
- Docker Compose for API, MongoDB and Redis; Nginx reverse-proxy example.

## Setup

1. Install Node.js 20+ and Docker Desktop.
2. Copy `.env.example` to `.env`; set a strong `JWT_SECRET`.
3. Start infrastructure: `docker compose up -d mongo redis`.
4. Install dependencies: `npm install`.
5. Start API: `npm run dev`.

API base URL: `http://localhost:5000/api`.

## Authentication

Protected routes expect `Authorization: Bearer <JWT>`. Tokens must be issued by a trusted authentication flow with a payload containing a `role`, for example `ADMIN` or `OPERATOR`. Token issuance/user management are intentionally outside the assignment's required API list; do not use a hard-coded production secret.

## API examples

### Create route
`POST /api/routes`

```json
{
  "sourceHub": "66c8a1000000000000000001",
  "destinationHub": "66c8a1000000000000000002",
  "distance": 12.5,
  "travelTime": 25,
  "fuelCost": 80,
  "trafficMultiplier": 1,
  "isBlocked": false
}
```

### Optimize path
`GET /api/optimize?source=66c8a1000000000000000001&destination=66c8a1000000000000000002`

### Update traffic
`POST /api/traffic/update`

```json
{ "routeId": "66c8a1000000000000000003", "trafficMultiplier": 1.8 }
```

### Top routes
`GET /api/analytics/top-routes`

### Health
`GET /api/health` (public).

## Algorithm details and complexity

- Dijkstra: adjacency list + binary min-heap, `O((V + E) log V)` time and `O(V + E)` memory.
- DFS cycle detection: `O(V + E)` time and `O(V)` auxiliary memory.
- Top-K: bounded heap, `O(E log K)` time and `O(K)` heap memory.
- Top-K interpretation: the assessment says "fastest delivery routes"; this implementation ranks individual direct route edges by `travelTime * trafficMultiplier`. If the evaluator intends fastest multi-hop paths between every hub pair, that is a different all-pairs/top-K-path problem and should be clarified.

## Engineering notes / explicit assumptions

1. The given weighted cost combines distance, travel time and fuel cost with fixed weights. Those inputs have different units; a real logistics product should normalize them (or document calibrated units) before comparing them. This implementation follows the assignment formula exactly.
2. Traffic multiplier is applied to travel time, not distance or fuel cost.
3. Routes are treated as directed edges. A reverse route must be stored separately.
4. The traffic endpoint persists the change, increments a graph version, then queues recalculation. The queue worker recalculates pending deliveries asynchronously.
5. The graph snapshot cache uses a short TTL and versioned keys. For high-write production systems, use a robust invalidation strategy and bounded graph partitions; do not cache an unbounded million-edge graph in every API instance.
6. `topCandidates()` bounds the candidate query to 10,000 records before the heap. For a true global Top 5 over very large collections, use an indexed aggregation/query strategy or maintain a materialized ranking updated on route changes.
7. Delivery updates are guarded by pending status, but fully race-safe production processing should use graph-version compare-and-set and an outbox/idempotency design.
8. For multiple API instances, configure the Socket.IO Redis adapter and authenticate socket connections. The included setup provides the single-instance Socket.IO baseline.
9. Add tenant ownership fields and tenant-scoped repository filters if the system is multi-tenant.

## Security / production checklist

- Replace wildcard CORS with explicit trusted origins.
- Implement login/token issuance and refresh-token rotation.
- Add socket JWT authentication and tenant authorization.
- Add MongoDB replica set for transactions if using transactions/outbox.
- Add structured logs, metrics, tracing, readiness/liveness checks and graceful worker shutdown.
- Add integration tests with disposable MongoDB/Redis instances and CI pipeline.

## Tests

Run `npm test`. Algorithm tests use Jest's ESM support; depending on the Node/Jest version, run with:

`NODE_OPTIONS=--experimental-vm-modules npm test`

## Suggested deployment

Build the Docker image, run MongoDB and Redis as managed services for production, deploy API containers behind Nginx/load balancer, terminate TLS at the proxy, keep secrets in a secret manager, and run BullMQ workers as separate processes. PM2 is an alternative process manager for a non-container Node deployment; do not run PM2 inside the same container unless there is a specific operational reason.
