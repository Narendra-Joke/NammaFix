# NammaFix

Multilingual, voice-first civic complaint reporting for English, Hindi, Kannada, and Marathi. The project includes a React/Vite client, shared validation/types, an Express API, and PostgreSQL-backed complaint REST endpoints.

## Requirements

- Node.js 22 or later and npm
- Docker Engine with Docker Compose (for container use)

No API keys or `.env` file are required. PostgreSQL is optional for the existing complaint workflow.

## Development

```sh
npm install
npm run dev
```

The Vite frontend is available at <http://localhost:3000>; it proxies `/api` to Express on port 3001. Check the backend with:

```sh
curl -fsS http://localhost:3000/api/health
```

Run TypeScript checks with `npm run typecheck`. Build all workspaces with `npm run build`.

## PostgreSQL development service

Start PostgreSQL for the existing host-based development workflow:

```sh
docker compose up -d postgres
docker compose ps
```

PostgreSQL persists data in the `nammafix-postgres-data` named volume. Its host port is bound to loopback only at port 5433 for local development; it is not exposed on public interfaces. For a fresh checkout, copy `.env.example` to `.env` and replace every `CHANGE_ME` value before starting Compose. Keep `POSTGRES_PASSWORD` and `PGPASSWORD` equal. The server reads the root `.env` with Node's built-in environment-file support; no dotenv package is needed.

If another local process already occupies host port 5433, set `POSTGRES_PORT` and `PGPORT` to the same free host port in `.env`. A backend running inside a future Compose service should instead use `PGHOST=postgres` and `PGPORT=5432`.

For host-based development, use `PGHOST=localhost` and `PGPORT=5433`. The containerized backend uses `PGHOST=postgres` and `PGPORT=5432` on the private Compose network. Its PostgreSQL pool connects lazily; the health endpoint remains available if PostgreSQL is stopped.

Start the existing application separately:

```sh
npm install
npm run dev
```

The frontend is available at <http://localhost:3000>. The database health endpoint is <http://localhost:3000/api/health/db> through Vite's proxy, or <http://localhost:3001/api/health/db> when calling Express directly. A ready database returns HTTP 200; an unavailable database returns HTTP 503 without connection details. Stop PostgreSQL with `docker compose down`; use `docker compose down -v` only if you intend to delete the persisted database volume.

## Docker deployment on IBM LinuxONE

The Compose deployment builds the Node workspaces in a multi-stage Dockerfile, serves the Vite SPA from Nginx, proxies `/api` to Express, and stores PostgreSQL data in the named `nammafix-postgres-data` volume. PostgreSQL has no public host port. A one-shot migration service applies the existing idempotent SQL migration before Express starts, including when the named database volume already exists.

On the Ubuntu 24.04 IBM LinuxONE Community Cloud instance, verify the host architecture and install/use Docker Engine with the Compose plugin. Do not set `platform: linux/amd64`; Compose selects native `s390x` variants:

```sh
uname -m
docker info --format '{{.Architecture}}'
if [ ! -f .env ]; then cp .env.example .env; fi
# Edit .env and replace all CHANGE_ME values with private values.
docker compose build --pull
docker compose up -d
docker compose ps
```

The Node 22 Debian Trixie image, Nginx stable image and PostgreSQL 16 Bookworm image publish `linux/s390x` variants. Verify the active deployment through Nginx:

```sh
curl -i http://localhost:3000/api/health
curl -i http://localhost:3000/api/health/db
docker compose logs -f frontend backend migrate postgres
```

Use `APP_PORT` in `.env` to select a different public HTTP port. Stop services while preserving database data with:

```sh
docker compose down
```

The Compose backend deliberately runs with `NODE_ENV=development` so its existing HttpOnly session cookie works over the hackathon's temporary plain HTTP endpoint. In this mode the cookie omits `Secure`. This is not suitable for production or for deployment over an untrusted network; production requires HTTPS and the production cookie setting.

The migration runner currently applies the existing initial `001_create_complaints.sql`, which is idempotent for creating the current table and index. It is not a general version-tracking migration framework for future schema changes.

## Demo authentication

Complaint API routes require the shared evaluator account. Set `DEMO_USERNAME`, `DEMO_PASSWORD`, and `SESSION_SECRET` in the private root `.env` or in the server process environment. `.env.example` contains placeholders only. If you already have a `.env`, add these variables without replacing your database configuration or sharing the file. Use a session secret with at least 32 characters. If any value is missing or the session secret is too short, login and complaint routes fail closed with a configuration error; public health endpoints remain available.

The API provides `POST /api/auth/login` with `{"username":"…","password":"…"}`, `GET /api/auth/me`, and `POST /api/auth/logout`. Successful login sets an eight-hour signed `nammafix_demo_session` cookie with `HttpOnly`, `SameSite=Strict`, and `Path=/`; it also sets `Secure` when `NODE_ENV=production`. The Vite proxy keeps browser requests on the frontend origin, so the strict same-site cookie setting works without cross-origin cookie configuration. Logout expires the browser cookie. Sessions are stateless, so a copied token cannot be revoked before expiry unless the session secret is rotated. This is one shared demo account, not a multi-user identity system.

## Complaint REST API

The Express service exposes complaint CRUD endpoints backed by the PostgreSQL `complaints` table. The authenticated frontend uses `POST` for confirmed new complaints, `PUT` for edits to existing reports, and `GET` for complaint history. PostgreSQL is the source of truth for complaint creation, editing and history. These are prototype reports; they are not submitted to a government or municipal authority.

Call the API directly on port 3001, or through the Vite `/api` proxy on port 3000. Creation and update accept the shared `ComplaintReport` shape:

```json
{
  "referenceId": "NMF-20261130-ABCDE",
  "description": "There is a pothole near BTM Layout.",
  "category": "pothole",
  "location": "BTM Layout",
  "urgency": "medium",
  "createdAt": "2026-11-30T10:30:00.000Z",
  "status": "saved_locally"
}
```

Endpoints:

| Method | Path | Behavior |
| --- | --- | --- |
| `POST` | `/api/complaints` | Create a report; returns `201` and the saved report. A duplicate reference ID returns `409`. |
| `GET` | `/api/complaints` | Return all reports, newest first (`200`). |
| `GET` | `/api/complaints/:referenceId` | Return one report (`200`) or `404` if absent. |
| `PUT` | `/api/complaints/:referenceId` | Replace editable report fields for an existing report (`200`); the path and body reference IDs must match. |
| `DELETE` | `/api/complaints/:referenceId` | Delete an existing report (`204`) or return `404` if absent. |

Malformed or schema-invalid input returns `400`. Unexpected database failures return a generic `500` response without SQL details or credentials. Example requests:

```sh
curl -i -X POST http://localhost:3001/api/complaints \
  -H 'Content-Type: application/json' \
  --data '{"referenceId":"NMF-20261130-ABCDE","description":"There is a pothole near BTM Layout.","category":"pothole","location":"BTM Layout","urgency":"medium","createdAt":"2026-11-30T10:30:00.000Z","status":"saved_locally"}'

curl -fsS http://localhost:3001/api/complaints
curl -fsS http://localhost:3001/api/complaints/NMF-20261130-ABCDE
```
