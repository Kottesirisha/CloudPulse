# CloudPulse

**CloudPulse – Interactive Cloud Dependency & Failure Impact Simulator**  
*Visualize Dependencies. Predict Failures. Understand Impact.*

> **Author:** Kotte Sirisha  
> **Assessment:** Frigga Cloud Software Developer Intern Technical Assessment  
> **Note:** CloudPulse is a simulated infrastructure analysis platform using static directed graphs and Breadth-First Search (BFS). It is **not** a real-time cloud monitoring or observability tool.

---

## Table of Contents

- [Problem Statement](#problem-statement)
- [Proposed Solution](#proposed-solution)
- [Key Features](#key-features)
- [Tech Stack](#tech-stack)
- [Application Architecture](#application-architecture)
- [Folder Structure](#folder-structure)
- [Database Design](#database-design)
- [REST API Documentation](#rest-api-documentation)
- [BFS Failure Simulation Algorithm](#bfs-failure-simulation-algorithm)
- [Time & Space Complexity](#time--space-complexity)
- [Prerequisites](#prerequisites)
- [Installation & Environment Setup](#installation--environment-setup)
- [Running the Application](#running-the-application)
- [Loading Demo Infrastructure](#loading-demo-infrastructure)
- [Example Failure Simulation](#example-failure-simulation)
- [Application Screenshots](#application-screenshots)
- [Testing & Verified Results](#testing--verified-results)
- [Known Limitations](#known-limitations)
- [Future Enhancements](#future-enhancements)
- [AI Development Experience & Code0 Documentation](#ai-development-experience--code0-documentation)
- [Author](#author)

---

## Problem Statement

Modern cloud applications consist of interconnected services such as frontends, API gateways, authentication providers, payment services, caches, and databases. When a foundational dependency fails, teams often struggle to determine quickly which direct and indirect dependent services will also become unavailable.

## Proposed Solution

CloudPulse provides an interactive MERN web application where developers can:

1. Register cloud services with type and criticality metadata.
2. Connect services as directed dependencies (`A → B` means **A depends on B**).
3. Visualize the topology with **React Flow**.
4. Simulate a service failure using a pure **reverse BFS** graph traversal engine.
5. Inspect affected services, healthy services, critical services hit, blast-radius percentage, and shortest representative propagation paths.
6. Persist every simulation snapshot in MongoDB for historical review.

## Key Features

- **Overview Dashboard:** Live MongoDB counts (services, dependencies, critical services, simulations), service type distribution, latest simulation impact card, and quick actions.
- **Service Manager:** Full CRUD with search by name, type filter, criticality filter, validation, duplicate-name prevention, and delete confirmation.
- **Interactive Dependency Map:** React Flow canvas with custom service nodes, directional arrows, zoom/pan/fit-view, minimap, drag-and-drop position persistence, visual edge creation, dropdown edge creation, edge deletion, and inspector panel.
- **Failure Simulator:** Authoritative backend BFS simulation with red (failed), orange (affected), and green (healthy) node styling, animated propagation edges, blast-radius progress bar, and propagation path breakdown.
- **Simulation History:** Searchable, sortable table of persisted simulation runs with a slide-over snapshot detail viewer and delete confirmation.
- **Idempotent Demo Loader:** Loads 8 realistic services and 8 dependency links without duplicating or overwriting existing data.

## Tech Stack

| Layer | Technologies |
|---|---|
| Frontend | React 18, Vite 6 (route-level code splitting & vendor chunks), Tailwind CSS 4, React Router DOM 7, Axios, `@xyflow/react`, Lucide React |
| Backend | Node.js (v22), Express 4, `express-rate-limit` 8, CORS, dotenv |
| Database | MongoDB, Mongoose `9.13.6` (MongoDB Node driver `7.9.1`) |
| Testing & Lint | Node.js built-in test runner (`node:test`, `node:assert/strict`), ESLint 9 |

## Application Architecture

```mermaid
flowchart LR
  User["Developer Browser"] --> Client["React + Vite + React Flow (client/)"]
  Client -->|"Axios REST API (/api/*)"| Server["Node.js + Express (server/)"]
  Server --> Controllers["Controllers & Validation Middleware"]
  Controllers --> Engine["Pure BFS Simulation Engine (simulationEngine.js)"]
  Controllers --> Models["Mongoose Models (Service, Dependency, Simulation)"]
  Models --> MongoDB[("MongoDB")]
```

## Folder Structure

```text
CloudPulse/
├── client/
│   ├── src/
│   │   ├── components/       # Reusable UI & React Flow node components
│   │   ├── pages/            # Dashboard, ServiceManager, DependencyMap, FailureSimulator, SimulationHistory, About
│   │   ├── services/         # Centralized Axios API client (api.js)
│   │   ├── utils/            # Shared constants, icon maps, formatters
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── eslint.config.js
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── server/
│   ├── config/               # MongoDB connection & constants/demo dataset
│   ├── controllers/          # MVC route handlers
│   ├── middleware/           # ObjectId validator, rate limiters, error handler, 404
│   ├── models/               # Mongoose schemas (Service, Dependency, Simulation)
│   ├── routes/               # Express API router
│   ├── services/             # Pure BFS simulationEngine.js & demoService.js
│   ├── tests/                # BFS unit/scale tests, security tests & API integration tests
│   ├── .env.example
│   ├── app.js
│   ├── eslint.config.js
│   ├── package.json
│   └── server.js
├── docs/
│   ├── screenshots/          # Verified application UI & Code0 screenshots
│   ├── CODE0_EXPERIENCE.md   # Genuine Code0 activities log (3 completed)
│   └── TEST_REPORT.md        # Verified test execution report
├── .gitignore
├── package.json
└── README.md
```

## Database Design

### 1. `services` Collection (`Service` model)
- `name` (required string, trimmed, 2–80 chars)
- `nameLower` (unique indexed lowercase string for case-insensitive duplicate prevention; hidden from API JSON output)
- `description` (optional string, max 500 chars)
- `type` (enum: `Frontend`, `Backend`, `API Gateway`, `Database`, `Cache`, `Authentication`, `Payment`, `Storage`, `Other`)
- `criticality` (enum: `Low`, `Medium`, `High`, `Critical`)
- `position` (`{ x: Number, y: Number }`)
- `createdAt`, `updatedAt`

### 2. `dependencies` Collection (`Dependency` model)
- `sourceServiceId` (ObjectId ref `Service`, required)
- `targetServiceId` (ObjectId ref `Service`, required)
- Unique compound index on `{ sourceServiceId: 1, targetServiceId: 1 }`
- Pre-validation blocks self-dependencies (`sourceServiceId === targetServiceId`)
- Cycles are permitted and handled safely during BFS traversal
- Deleting a service automatically deletes all related dependency documents

### 3. `simulations` Collection (`Simulation` model)
- `failedServiceId`, `failedServiceName`, `failedServiceType`, `failedServiceCriticality`
- `affectedServices`, `healthyServices`, `criticalServicesAffected`
- `totalServices`, `failedCount`, `affectedCount`, `healthyCount`, `impactPercentage`
- `propagationPaths`, `highlightedEdgeKeys`
- `infrastructureSnapshot` (`{ services, dependencies }`) so history remains accurate even after edits/deletions
- `createdAt`

## REST API Documentation

Base URL: `http://localhost:5000/api`

| Group | Method | Endpoint | Description |
|---|---|---|---|
| Health | `GET` | `/health` | Server and MongoDB connection status (`200` connected, `503` degraded) |
| Dashboard | `GET` | `/dashboard` | Live totals, service distribution, recent simulations, latest simulation |
| Services | `GET` | `/services` | List services (supports `?search=&type=&criticality=`) |
| Services | `GET` | `/services/:id` | Get service details with incoming/outgoing dependencies |
| Services | `POST` | `/services` | Create a new service (`201`, rejects duplicate names with `409`) |
| Services | `PUT` | `/services/:id` | Update service fields or node position |
| Services | `DELETE` | `/services/:id` | Delete service and cascade-delete related dependencies |
| Dependencies | `GET` | `/dependencies` | List all dependencies (populated) |
| Dependencies | `POST` | `/dependencies` | Create `A → B` dependency (blocks self-edges, duplicates, invalid/missing IDs) |
| Dependencies | `DELETE` | `/dependencies/:id` | Remove a dependency edge |
| Graph | `GET` | `/graph` | Fetch all services and valid dependencies for React Flow |
| Demo | `POST` | `/demo` | Idempotently load 8 demo services and 8 dependencies |
| Simulations | `POST` | `/simulations` | Execute BFS simulation for `{ failedServiceId }` and persist result |
| Simulations | `GET` | `/simulations` | List simulation history (supports `?search=&sort=`) |
| Simulations | `GET` | `/simulations/:id` | Retrieve full simulation record including snapshot |
| Simulations | `DELETE` | `/simulations/:id` | Delete a simulation history record |

## BFS Failure Simulation Algorithm

Implemented as a pure, side-effect-free module in `server/services/simulationEngine.js`.

1. **Edge convention:** `sourceServiceId → targetServiceId` means **source depends on target**.
2. **Reverse adjacency list:** Build `reverseAdj[target].push(source)` while ignoring duplicate edges and self-loops.
3. **Breadth-First Search:**
   - Initialize `visited = Set([failedServiceId])`, `queue = [failedServiceId]`, `queueIndex = 0`, `parentMap = Map()`, `depthMap = Map([[failedServiceId, 0]])`.
   - Dequeue in O(1) using `queueIndex` instead of `Array.shift()`.
   - For each dependent not yet in `visited`, mark visited, record parent and depth, enqueue, and append to `affectedOrder`.
4. **Impact percentage:**

```text
impactPercentage = ((failedCount + affectedCount) / totalServices) × 100
```

Rounded consistently to two decimal places.

5. **Propagation paths:** Reconstruct shortest representative chains (`failed → ... → affected`) using `parentMap`.

## Time & Space Complexity

Let `V` be the number of services and `E` be the number of dependencies:

- **Core BFS Traversal Time:** `O(V + E)` (build reverse adjacency list + visit each reachable node and edge at most once using an index-pointer queue).
- **Core BFS Traversal Space:** `O(V + E)` (reverse adjacency list, `visited` set, queue, `parentMap`, `depthMap`).
- **Additional Reporting Overhead:** Reconstructing propagation paths for all affected nodes can take up to `O(V²)` worst-case time and space on a deep chain. Storing `infrastructureSnapshot` requires `O(V + E)` space per saved simulation.

## Prerequisites

- **Node.js** `>= 20` (tested on `v22.19.0`)
- **npm** `>= 10`
- **MongoDB** **Atlas** cluster URI or local MongoDB configured as a replica set (required because service deletion and demo loading use multi-document transactions via `session.withTransaction`)

## Installation & Environment Setup

1. Install dependencies for both backend and frontend:

```bash
npm run install:all
```

2. Create `server/.env` from `server/.env.example`:

```env
PORT=5000
MONGODB_URI=mongodb://127.0.0.1:27017/cloudpulse
CLIENT_URL=http://localhost:5173
```

*(For MongoDB Atlas, replace `MONGODB_URI` with your Atlas connection string. Do not commit `.env` files.)*

3. Create `client/.env` from `client/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

## Running the Application

Open two terminals from the project root:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
npm run dev:server

# Terminal 2 — Frontend UI (http://localhost:5173)
npm run dev:client
```

Production build of the frontend:

```bash
npm run build
```

## Loading Demo Infrastructure

Click **Load Demo Infrastructure** on the Overview page (or send `POST /api/demo`). It idempotently inserts:

- **Services (8):** Web Frontend, API Gateway, Authentication Service, Order Service, Payment Service, PostgreSQL Database, Redis Cache, Notification Service.
- **Dependencies (8):**
  - Web Frontend → API Gateway
  - API Gateway → Authentication Service, Order Service, Payment Service
  - Order Service → PostgreSQL Database, Redis Cache, Notification Service
  - Authentication Service → PostgreSQL Database

## Example Failure Simulation

Simulating failure on **PostgreSQL Database** in the demo infrastructure:

- **Failed:** PostgreSQL Database (1)
- **Affected:** Order Service, Authentication Service, API Gateway, Web Frontend (4)
- **Healthy:** Payment Service, Redis Cache, Notification Service (3)
- **Overall Impact:** `(1 + 4) / 8 × 100 = 62.5%`
- **Critical Services Impacted (4):** PostgreSQL Database, Order Service, Authentication Service, API Gateway

## Application Screenshots

### 1. Overview Dashboard

Displays live MongoDB infrastructure counts (services, dependencies, critical services, and simulations), service type distribution, latest simulated blast radius, quick actions, and recent simulation activity.

![CloudPulse Overview Dashboard](./docs/screenshots/dashboard.png)

### 2. Service Manager

Provides full CRUD management for cloud services with live search by name, service type and criticality filters, validation feedback, and delete confirmation dialogs.

![CloudPulse Service Manager](./docs/screenshots/service-manager.png)

### 3. Dependency Map

Interactive React Flow topology where each directed edge (`A → B`) represents **A depends on B**. Supports drag-and-drop position persistence, visual node connections, dropdown link creation, dependency deletion, zoom/pan/fit-view controls, compact minimap, and a node/edge inspector panel.

![CloudPulse Dependency Map](./docs/screenshots/dependency-map.png)

### 4. Failure Simulator

Authoritative backend reverse-BFS failure analysis showing the failed service in red, affected dependents in orange, healthy services in green, animated propagation paths, blast-radius progress bar (`62.5%` on the demo PostgreSQL Database scenario), and shortest representative propagation chains.

![CloudPulse Failure Simulator](./docs/screenshots/failure-simulator.png)

### 5. Simulation History

Searchable and sortable record of persisted simulation runs stored in MongoDB, including a snapshot detail drawer so historical analyses stay accurate even if services or dependencies change later.

![CloudPulse Simulation History](./docs/screenshots/simulation-history.png)

### 6. About

Concise project overview covering the problem statement, reverse-BFS algorithm and `O(V + E)` traversal complexity, MERN technology stack, application limitations, and developer details.

![CloudPulse About Page](./docs/screenshots/about.png)

### Code0 Usage Evidence

Screenshot from the **Code0 VS Code extension** (`frigga.code0`) on cumulative branch `code0/c-users-kotte-code0-plans-cloudpulse-bfs-activity3` showing the completed Code0 tasks panel.

![Code0 VS Code Extension Evidence](./docs/screenshots/code0-evidence.png)

## Testing & Verified Results

Run unit tests (no database required):

```bash
npm test --prefix server
```

Run API integration tests (requires running MongoDB):

```bash
npm run test:api --prefix server
```

Run all unit and API integration tests:

```bash
npm run test:all --prefix server
```

Run all backend tests:

```bash
npm run test:all
```

Run linters:

```bash
npm run lint
```

### Previously Verified Results (see [`docs/TEST_REPORT.md`](./docs/TEST_REPORT.md))

- **BFS Unit Tests (`server/tests/simulationEngine.test.js`):** `12/12 PASSED`
- **MongoDB API Integration Tests (`server/tests/api.integration.test.js`):** `3/3 PASSED` against isolated `cloudpulse_test` DB
- **End-to-End Browser Verification (`http://localhost:5173`):** All 8 functional & responsive checks **PASSED** (`0` console errors, `0` failed HTTP requests)
- **ESLint (`server` & `client`):** `0 errors, 0 warnings`
- **Client Production Build (`vite build`):** Passed in `8.76s` (`522.49 kB` minified / `164.56 kB` gzip)

### Latest Cumulative Verification (2026-12-19)

- `npm run test:all`: **25/25 passed** in `10.30s` (17 BFS unit & scale tests, 5 security/input tests, 3 MongoDB API integration tests).
- `npm audit --prefix server` & `npm audit --prefix client`: **0 vulnerabilities** each.
- `npm ls mongoose mongodb --prefix server`: `mongoose@9.13.6`, `mongodb@7.9.1`.
- `npm run lint` (`server` & `client`): **0 errors, 0 warnings**.
- `npm run build --prefix client`: passed in `3.24s` with **zero chunk-size warnings** after route-level `React.lazy` code splitting and vendor chunk separation (`index.js`: `4.31 kB`, `ui-vendor`: `75.35 kB`, `react-vendor`: `181.51 kB`, `xyflow-vendor`: `191.20 kB`, routes: `5.22–11.42 kB`).
- Read-only live API smoke tests & production `vite preview` asset checks: all passed (`GET /api/health` → `200`, `dashboard`/`services`/`dependencies`/`graph`/`simulations` → `200`, invalid ID → `400`, unknown route → `404`, all split chunks + `/history` → `200`).
- The expected demo PostgreSQL failure impact remains **62.5%** (`4/8` affected, `4` critical impacted). API integration tests use only the isolated `cloudpulse_test` database.
- Core graph traversal is `O(V + E)` time and space. Reporting all representative paths can add `O(V²)` time and output space in a long chain.
- Cumulative baseline branch: `code0/c-users-kotte-code0-plans-cloudpulse-bfs-activity3` (commit `41428fa707a2ef2af6cf9d7757c0d972c44b1ece`).
- Note: Interactive Chrome browser re-verification after code splitting could not be executed in this final pass because Chrome remote debugging was unavailable (`DevToolsActivePort` not found); the prior full 8/8 browser QA pass on `http://localhost:5173` succeeded with `0` console errors and `0` failed requests.

## Known Limitations

- Single-user local assessment MVP with no authentication by design. All API endpoints are unauthenticated; authentication and authorization are a known limitation and must be added before production or public deployment.
- Models static binary failure propagation (does not simulate partial degradation, failovers, retries, or latency).
- No real-time telemetry or live cloud provider integrations.
- Service deletion and idempotent demo loading use MongoDB transactions (`session.withTransaction`), which require MongoDB Atlas or a local replica set rather than standalone `mongod`.
- Rate limiters use in-memory stores suitable for single-instance local deployment; a shared store (e.g., Redis) would be needed for horizontally scaled deployments.

## Future Enhancements

- JWT/OAuth authentication and multi-workspace support.
- Shared rate-limit store (e.g., Redis) for multi-instance deployments.
- Redundancy / failover group modeling (e.g., primary/replica databases).
- Exportable simulation reports (JSON/CSV) and side-by-side comparison of two runs.

## AI Development Experience & Code0 Documentation

- **Code0 (`frigga.code0`) — 3 Completed & Verified Activities:**
  1. **Backend Security Review & Hardening** — rate limiters, bounded coordinates/queries, non-string ObjectId guards, sanitized DB errors, transactional delete/demo loader, isolated `cloudpulse_test` DB safeguards, and 5 security tests.
  2. **Dependency Security & Mongoose 9 Compatibility Review** — pinned `mongoose@9.13.6` (`mongodb@7.9.1`), callback-free `pre('validate')` hooks, async `validate()`, root `test:all` script, and clean server/client audits (`0 vulnerabilities`).
  3. **BFS Algorithm Correctness & Scale Testing** — complexity audit (`O(V + E)` traversal, `O(V²)` worst-case explicit path reporting) and 5 new scale/graph-shape tests (1,000-node fan-out, 500-node chain, interconnected cycles, shortest multi-route path, 1,000-node disconnected graph), preserving the `62.5%` demo result.
- **Antigravity Assistance:** Antigravity was used separately for initial project scaffolding and the final submission readiness review (Vite route-level code splitting, non-mutating browser QA verification, and documentation polish). Antigravity work is **not** counted or claimed as Code0 usage.
- Full evidence and commit references are documented in [`docs/CODE0_EXPERIENCE.md`](./docs/CODE0_EXPERIENCE.md).

## Author

**Kotte Sirisha**  
GitHub: [@Kottesirisha](https://github.com/Kottesirisha)
