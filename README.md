# Logistics Route Optimization System (JavaScript)

This is an update of the existing assessment project, not a rebuild. It retains the modular Express/Mongoose architecture and addresses the five resubmission areas.

## Requirements addressed

### 1. Application security
- User model with bcrypt password hashing and role-based accounts (`ADMIN`, `OPERATOR`, `VIEWER`).
- Registration creates least-privilege `VIEWER` accounts; only an existing `ADMIN` can create privileged users.
- Short-lived JWT access tokens, refresh JWTs stored as SHA-256 hashes, refresh-token rotation with atomic compare-and-set, logout revocation and token-version invalidation.
- API authentication rechecks account status and token version in MongoDB.
- Socket.IO JWT authentication, active-account/token-version check, and role-checked hub room subscriptions.
- Explicit CORS allowlist, Helmet, request-size limit, Mongo sanitization and general/auth-specific rate limits.

### 2. Database design and integrity
- Hub geographic coordinates validate longitude/latitude ranges; geospatial and query indexes.
- Route validates non-negative bounded metrics, traffic multiplier, no self-loop, unique source/destination pair, active/blocked query indexes.
- Route creation checks both referenced hubs exist and are active.
- Delivery validates source/destination and numeric cost; status/updatedAt and graphVersion/status indexes.
- Delivery assignment and status changes use conditional updates (compare-and-set) to prevent stale concurrent writes.

### 3. Core algorithms
- Dijkstra uses a binary min-heap, the assignment weighted formula, traffic-adjusted travel time, and excludes blocked/inactive routes. Invalid/non-finite/negative inputs are rejected.
- Dynamic traffic/block changes increment a graph version, invalidate the legacy cache key and enqueue recalculation.
- Directed DFS cycle detection is iterative to avoid recursion stack overflow on large graphs.
- Top-K direct route algorithm uses a bounded heap (`O(E log K)`, `O(K)` memory). The API uses a MongoDB aggregation for a globally ranked Top 5 without loading every route into application memory. It ranks individual direct edges by `travelTime * trafficMultiplier`, matching the stated direct-route interpretation.

### 4. Workflow reliability
- Traffic and route availability changes enqueue versioned, deduplicated BullMQ jobs.
- Worker checks graph version while processing and abandons stale work when conditions change again.
- Pending deliveries are fetched in bounded batches with an `_id` cursor.
- Assignment updates only succeed while delivery status remains `PENDING`; concurrent status changes are not overwritten.
- Allowed status transitions: `PENDING -> ASSIGNED/CANCELLED`, `ASSIGNED -> IN_TRANSIT/CANCELLED`, `IN_TRANSIT -> DELIVERED`. Terminal states cannot transition.
- Jobs are retriable with exponential backoff; worker concurrency is limited to one per worker process.

### 5. Performance and scalability
- Indexed MongoDB queries, a materialized `effectiveTravelTime` ranking field with a compound index, bounded delivery batches, Redis versioned graph snapshots and TTL. Run `npm run migrate:route-metrics` once after deploying this version to backfill existing route documents.
- Queue worker has a per-job processing cap of 100,000 pending deliveries to bound job duration. Larger backlogs should be continued by scheduled/chained jobs and monitored.
- Dijkstra currently loads the active graph snapshot into each API/worker process. For a true million-edge production deployment, partition the graph by region/tenant, use dedicated graph workers or a graph service, maintain a durable materialized graph snapshot, and benchmark memory/latency. Redis is not intended to hold an unbounded graph on every API instance.
- For multiple Socket.IO instances, configure the official Socket.IO Redis adapter and sticky sessions at the load balancer; the included socket server is authenticated single-instance baseline.

## Setup

1. Use Node.js 20+ and Docker Desktop.
2. Copy `.env.example` to `.env`.
3. Generate two independent random secrets of at least 32 characters for `JWT_SECRET` and `JWT_REFRESH_SECRET`.
4. Start MongoDB and Redis: `docker compose up -d mongo redis`.
5. Install packages: `npm install`.
6. Create the first administrator once:
   - PowerShell:
     `$env:ADMIN_NAME="System Admin"; $env:ADMIN_EMAIL="admin@example.com"; $env:ADMIN_PASSWORD="Use-A-Strong-Password-Here"; npm run create-admin`
   - Bash:
     `ADMIN_NAME="System Admin" ADMIN_EMAIL="admin@example.com" ADMIN_PASSWORD="Use-A-Strong-Password-Here" npm run create-admin`
7. Start API: `npm run dev`.

API base URL: `http://localhost:5000/api`. Set `CLIENT_ORIGIN` to a comma-separated list of exact trusted browser origins. Requests without an Origin header (e.g. Postman) are permitted.

## Authentication endpoints

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/auth/register` | Public; creates VIEWER only |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/refresh` | Public; requires refresh token |
| POST | `/api/auth/logout` | Authenticated |
| POST | `/api/auth/users` | ADMIN; create ADMIN/OPERATOR/VIEWER |
| GET | `/api/auth/users` | ADMIN |

Login returns `accessToken` and `refreshToken`. Use `Authorization: Bearer <accessToken>` for protected APIs. On access-token expiry, call refresh with `{ "refreshToken": "..." }`, replace both tokens with the newly returned pair, and discard the old refresh token. Logout invalidates the token version and stored refresh token.

## Assessment APIs

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/routes` | ADMIN, OPERATOR |
| GET | `/api/optimize?source=<hubId>&destination=<hubId>` | Authenticated |
| POST | `/api/traffic/update` | ADMIN, OPERATOR |
| POST | `/api/routes/block` | ADMIN, OPERATOR |
| GET | `/api/analytics/top-routes` | Authenticated |
| GET | `/api/analytics/cycles` | ADMIN, OPERATOR |
| PATCH | `/api/deliveries/:id/status` | ADMIN, OPERATOR |
| GET | `/api/health` | Public |

Create route body:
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

Traffic update:
```json
{ "routeId": "66c8a1000000000000000003", "trafficMultiplier": 1.8 }
```

Block/unblock route:
```json
{ "routeId": "66c8a1000000000000000003", "isBlocked": true }
```

Delivery status:
```json
{ "status": "IN_TRANSIT" }
```

## Socket.IO

Connect with:
```js
const socket = io(API_URL, { auth: { token: accessToken } });
socket.emit("hub:subscribe", hubId, result => console.log(result));
```
Only authenticated ADMIN/OPERATOR users may subscribe to hub rooms. The server emits `delivery:route-updated` events after a successful conditional assignment.

## Algorithm complexity

- Dijkstra: `O((V + E) log V)` time; `O(V + E)` graph memory.
- Iterative DFS: `O(V + E)` time; `O(V)` auxiliary memory.
- Top K heap: `O(E log K)` time; `O(K)` auxiliary memory. API aggregation performs server-side global ranking and returns only K rows.

## Tests

Run:
```bash
NODE_OPTIONS=--experimental-vm-modules npm test
```
The included tests cover shortest paths, blocked edges, same-node paths, unreachable nodes, invalid weights, traffic weighting, directed cycles, deep graph traversal and Top-K behavior.

## Deployment notes

Use TLS at Nginx/load balancer, store secrets in a secret manager, run API and BullMQ workers as separate processes/containers, use MongoDB replica set for transactions if later adding an outbox, monitor queue lag and worker failures, and add the Socket.IO Redis adapter when horizontally scaling socket servers.
