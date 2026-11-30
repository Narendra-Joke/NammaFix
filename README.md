# NammaFix

## Making civic reporting accessible to every Indian

**A multilingual, voice-first platform that makes reporting local civic issues simpler and more accessible.**

[Open the live NammaFix demo](http://148.100.112.29) · [View the source on GitHub](https://github.com/Narendra-Joke/NammaFix)

> **Microphone access note:** The live hackathon demo uses HTTP. Browser-native speech recognition may require HTTPS and might not work in every browser. You can still submit complaints using text input or an external voice-dictation tool such as Wispr Flow.

NammaFix is a working civic-reporting prototype developed for the **Scaler × Wispr Flow Build for Bharat hackathon**. Residents can describe a local issue in English, Hindi, Kannada or Marathi, review the details identified by the application, and save a report to a shared PostgreSQL-backed demo. The interface supports browser speech recognition where available, along with ordinary typing and compatible dictation tools such as Wispr Flow.

The application is a practical foundation for more accessible civic reporting. Reports saved in NammaFix are **not** submitted to government or municipal systems, and the prototype does not guarantee that an issue will be resolved.

## The problem

Residents may have to find the right department or reporting channel before they can report a pothole, overflowing waste or another local problem. A form that is difficult to use in a resident's preferred language, or that expects a precise address, can add friction. People also need a clear way to review what they entered before saving it.

NammaFix explores a simpler reporting experience: describe the problem in familiar language, clarify missing details, and review the report before confirming. It does not replace official reporting channels.

## Our solution

The application accepts typed or dictated descriptions. Deterministic, local rules look for supported issue expressions and location cues; the user can edit the resulting category, location and urgency. When the category or location is missing or uncertain, the existing flow asks for clarification rather than filling in a guess. A review step requires explicit confirmation before the report is saved to PostgreSQL.

This approach is intended to reduce language and form-entry barriers for residents, commuters, older adults and people who prefer regional languages. Speech availability still depends on the browser, device, permissions and its speech-recognition service.

## Target users and use cases

- A resident reports potholes or damaged roads near their neighbourhood.
- A commuter reports accumulated garbage or a broken streetlight.
- A household reports a water-supply interruption or blocked drainage.
- A person describes an issue in English, Hindi, Kannada or Marathi, including mixed-language wording.
- A user types a complaint or uses the browser's speech input or another dictation tool in the complaint text box.

## Implemented features

- **Complaint entry:** natural-language descriptions through editable text input.
- **Voice input:** browser `SpeechRecognition` with a `webkitSpeechRecognition` fallback, using `en-IN`, `hi-IN`, `kn-IN` or `mr-IN` according to the selected interface language. The UI handles unsupported browsers and recognition errors; manual typing remains available.
- **Dictation compatibility:** any dictation tool that types into the focused complaint field can be used. NammaFix does not use or claim a private Wispr Flow API integration.
- **Multilingual extraction:** deterministic rules match supported English, Hindi, Kannada, Marathi, mixed-language and selected transliterated terms. Extraction runs locally without a hosted LLM or paid inference API.
- **Category, location and urgency:** the user can edit extracted fields. Urgency defaults to medium unless an existing rule identifies a higher or lower level.
- **Clarification:** missing or ambiguous category and location information is handled by the existing follow-up flow. Multiple detected categories leave the category unresolved so the user can choose; conflicting locality candidates leave location blank.
- **Review and confirmation:** the review shows the original complaint and editable details. The user may return to edit or explicitly confirm.
- **Reference and persistence:** after confirmation, the client generates a readable `NMF-YYYYMMDD-XXXXX` reference and saves the report through the authenticated API to PostgreSQL. The success screen shows the saved reference.
- **Complaint history:** history loads from PostgreSQL and displays report details and the `Saved in NammaFix demo` status. Each account sees only its own reports.
- **Editing and deletion:** existing reports can be edited and deleted. Deletion requires confirmation and removes the database record on success.
- **Authentication:** individual accounts use signed, expiring HttpOnly session cookies; complaint access is scoped to the signed-in account.
- **Temporary drafts:** unfinished complaint workflow state is stored in browser `sessionStorage` and restored after refresh. This is not used as saved complaint storage or as an authentication session.
- **Responsive multilingual UI:** the application interface and login are available in English, Hindi, Kannada and Marathi, with responsive layouts.

The complaint description remains in the language and wording entered by the user. The application does not provide offline translation of arbitrary complaint text.

## Supported languages and issue categories

**Interface and speech-recognition locales**

| Language | Web Speech API locale |
| --- | --- |
| English | `en-IN` |
| Hindi | `hi-IN` |
| Kannada | `kn-IN` |
| Marathi | `mr-IN` |

Speech recognition support and service availability vary by browser and device. Users can always type in the complaint field.

**Issue categories**

The interface offers pothole, road damage, garbage, broken streetlight, water supply, drainage and other civic issue. Pothole and road damage are separate category IDs in the current shared schema; together they cover the requested road-issue group. Extraction is keyword and expression based, not generated by an AI model. It may require user clarification for unfamiliar phrasing.

## How NammaFix works

1. A resident opens NammaFix, registers an account (or signs in), and enters the complaint workspace.
2. The user chooses English, Hindi, Kannada or Marathi for the interface.
3. The user types a complaint or explicitly starts browser speech recognition. Final recognized speech is appended to the editable complaint text.
4. The user selects **Find complaint details**. Local rules extract a likely category, location and urgency.
5. If category or location information is missing or ambiguous, the application asks one follow-up at a time. The user can edit the extracted fields.
6. The user selects **Validate details**. The application checks the complaint using the shared Zod schema and opens the review step when required details are valid.
7. The user reviews the original description and details, chooses **Back to edit** if needed, or selects **Confirm and save**.
8. The application generates a reference ID and sends the report to PostgreSQL through the Express API. A success message and reference are shown only after the API confirms the save.
9. The user can view, edit or delete reports in Complaint history. The displayed status means saved in the NammaFix demo; it is not a municipal progress update.

## Architecture

```mermaid
flowchart LR
    U[Resident / evaluator]
    subgraph Browser[Browser]
        UI[React + TypeScript UI<br/>Vite-built SPA]
        SR[Web Speech API<br/>where supported]
        SHARED[Shared TypeScript types<br/>and Zod schemas]
        SR -->|editable transcript| UI
    end
    subgraph Compose[Docker Compose deployment]
        NGINX[Nginx<br/>static SPA and /api proxy]
        API[Node.js + Express<br/>auth and complaint routes]
        PG[(PostgreSQL 16<br/>persistent named volume)]
        MIG[One-shot SQL migration service]
        NGINX -->|/api requests| API
        API -->|parameterized queries| PG
        MIG -->|initial schema migration| PG
    end
    U --> UI
    UI -->|same-origin /api<br/>session cookie included| NGINX
    SHARED -. imported by client and server .-> UI
    SHARED -. imported by client and server .-> API
```

The frontend is a React single-page application built by Vite and served by Nginx. Nginx serves static assets, supports SPA fallback routing, and forwards `/api` requests to Express. Express validates report data against shared Zod schemas, authenticates protected complaint routes, and uses a reusable PostgreSQL pool and parameterized repository queries. Docker Compose starts PostgreSQL, the one-shot migration, backend and frontend services. The shared package keeps client and server types and validation contracts aligned.

There is no local AI model, external AI service, GPS component, image service or municipal-system connection in this architecture.

## Technology stack

| Technology | Purpose in NammaFix |
| --- | --- |
| React | Complaint, review, history and login interfaces |
| TypeScript | Frontend, backend and shared application types |
| Vite | Frontend development server and production build |
| Node.js | Backend runtime and workspace build environment |
| Express | Health, authentication and complaint REST endpoints |
| Zod | Shared request and report validation |
| PostgreSQL 16 | Persistent complaint storage |
| `pg` | Node.js PostgreSQL connection pool and queries |
| Browser Web Speech API | Optional speech-to-text input where supported |
| Docker / Docker Compose | Container build, service orchestration and persistent volume |
| Nginx | Production static hosting, API reverse proxy and SPA fallback |
| Vitest | Automated unit and component tests |

The npm workspace structure allows the frontend and backend to import the same TypeScript contracts. PostgreSQL provides persistent storage beyond a browser session. Docker Compose provides a repeatable multi-service deployment. The speech feature uses browser capabilities instead of a required paid API.

## API reference

The frontend calls relative `/api` URLs through the Vite proxy during development or through Nginx in the Compose deployment. Complaint endpoints require the signed-in user's session cookie. Health endpoints are public.

| Method | Endpoint | Authentication | Purpose / response |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Application health; `200` with `{ "status": "ok" }`. |
| `GET` | `/api/health/db` | Public | Database probe; `200` when connected, `503` when unavailable. |
| `POST` | `/api/auth/register` | Public, rate limited | Creates a normalized unique username and bcrypt password hash; returns `201`, or `400`/`409` for invalid or duplicate details. Registration then requires sign in. |
| `POST` | `/api/auth/login` | Public | Accepts username and password; sets the session cookie on success, returns `401` for invalid credentials. |
| `GET` | `/api/auth/me` | Public | Checks the cookie; returns the authenticated user's ID and username or `401`. |
| `POST` | `/api/auth/logout` | Public | Expires the session cookie. |
| `POST` | `/api/complaints` | Required | Creates a validated report; `201`, or `409` for a duplicate reference. |
| `GET` | `/api/complaints` | Required | Lists reports newest first. |
| `GET` | `/api/complaints/:referenceId` | Required | Retrieves one report, or `404` if absent. |
| `PUT` | `/api/complaints/:referenceId` | Required | Updates an existing report; path and body reference IDs must match. |
| `DELETE` | `/api/complaints/:referenceId` | Required | Deletes a report; returns `204` on success or `404` if absent. |

Invalid complaint input returns `400`; unauthenticated complaint access returns `401`. Unexpected server errors use generic responses and do not expose SQL details or credentials. These APIs operate on NammaFix prototype reports; they do not submit to government authorities.

The complaint body uses the shared `ComplaintReport` shape:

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

Example authenticated API use from a local development setup (replace placeholders locally; never put real credentials in this README):

```sh
# Create an account (once), then log in and save the HttpOnly session cookie.
curl -i -X POST http://localhost:3001/api/auth/register \
  -H 'Content-Type: application/json' \
  --data '{"username":"user1","password":"user1","confirmPassword":"user1"}'
curl -i -c cookies.txt -X POST http://localhost:3001/api/auth/login \
  -H 'Content-Type: application/json' \
  --data '{"username":"user1","password":"user1"}'

# List, retrieve, create, update or delete reports using that cookie jar.
curl -b cookies.txt http://localhost:3001/api/complaints
curl -b cookies.txt http://localhost:3001/api/complaints/NMF-20261130-ABCDE
```

## Authentication and data persistence

Residents can create an account from Sign Up with a unique username and a password of at least 4 characters. Usernames are trimmed, lowercased and restricted to 3–30 ASCII letters, numbers and underscores. Passwords are hashed with bcrypt before storage. Registration returns a success message, after which the resident signs in. Login issues an eight-hour signed token in the `nammafix_demo_session` cookie. The cookie is `HttpOnly`, `SameSite=Strict`, and `Path=/`; the backend adds `Secure` when `NODE_ENV=production`. Logout expires the cookie. The browser client includes credentials on authentication and complaint requests.

Every complaint query is filtered by the user ID in the verified session; the API ignores client-supplied ownership. A different account receives `404` when requesting another user's complaint. Sessions are signed, stateless cookies and expire after eight hours; rotating `SESSION_SECRET` invalidates existing sessions. This prototype does not yet support account recovery, username changes or account deletion.

Confirmed reports and edits are persisted in PostgreSQL. Reference IDs are unique in the database. The current API contract stores report status as `saved_locally`, and history labels it **Saved in NammaFix demo**. No live status tracking is implemented. Unsubmitted drafts are kept temporarily in `sessionStorage`; authenticated identity is checked from the server-issued cookie, not restored from browser storage.

## Docker and IBM LinuxONE deployment

The submitted deployment uses Docker Compose on an IBM LinuxONE Community Cloud host running Ubuntu 24.04 on `s390x`. The repository does not force `linux/amd64`; Docker selects the architecture-specific image variants for the host. The multi-stage [Dockerfile](Dockerfile) builds the npm workspaces, packages the Express backend, and builds the Vite SPA for [Nginx](deploy/nginx.conf).

Compose defines:

- **`postgres`** — PostgreSQL 16, bound to loopback on the host for local development, with a health check and the named `nammafix-postgres-data` volume.
- **`migrate`** — a one-shot backend runner that waits for database health and applies versioned migrations before the backend starts.
- **`backend`** — Express on the private Compose network at `postgres:5432`, with a health check at `/api/health`.
- **`frontend`** — Nginx on host port `APP_PORT` (default `3000`); it serves the SPA and proxies `/api` to the backend.

The PostgreSQL service has no public host port. Its named volume persists across ordinary container recreation. Migrations are version tracked and run transactionally. Any still-unowned legacy complaints are assigned to a reserved `legacy_owner` database user with a random, undisclosed bcrypt password hash. Existing report fields remain unchanged; no evaluator credential is needed for this one-time backfill or for future registration and login.

The current public demo is served over **HTTP** at <http://148.100.112.29>. Compose runs the backend with `NODE_ENV=development`, so the session cookie does not have the `Secure` attribute. This is a temporary hackathon deployment setting, not suitable for production or untrusted networks. A production deployment needs HTTPS, secure cookie configuration, hardened secrets, and a reviewed deployment configuration.

## Run the application with Docker Compose

### Prerequisites

- Git
- Docker Engine with the Docker Compose plugin
- A browser that can reach the host and, for voice input, supports the relevant Web Speech API capability

### Clone and configure

```sh
git clone https://github.com/Narendra-Joke/NammaFix.git
cd NammaFix
cp .env.example .env
```

Edit `.env` before starting Compose. Replace every `CHANGE_ME` placeholder with private values. Set a strong database password and use the same value for `POSTGRES_PASSWORD` and `PGPASSWORD`. Generate a session secret of at least 32 bytes, for example with `openssl rand -hex 32`. Do not commit or share `.env`.

On Windows PowerShell, create the file with:

```powershell
Copy-Item .env.example .env
notepad .env
```

### Build, start and check health

The required Compose command is:

```sh
docker compose up --build
```

It builds and starts PostgreSQL, the migration runner, backend and frontend. For a detached start, use `docker compose up --build -d`. The frontend is available at <http://localhost:3000> (or `APP_PORT` if changed).

Check service state and the public health routes. If `APP_PORT` is not `3000`, use that configured port in the URLs:

```sh
docker compose ps
curl -i http://localhost:3000/api/health
curl -i http://localhost:3000/api/health/db
```

View service logs:

```sh
docker compose logs -f frontend backend migrate postgres
```

Stop the services without deleting persisted database data:

```sh
docker compose down
```

Do not use `docker compose down -v` unless you intentionally want to delete the PostgreSQL volume and its data.

### Verify on IBM LinuxONE

On the Ubuntu 24.04 IBM LinuxONE host, confirm the native architecture and run the Compose deployment without an AMD64 platform override:

```sh
uname -m
docker info --format '{{.Architecture}}'
docker compose build --pull
docker compose up -d
docker compose ps
curl -i http://localhost:3000/api/health
curl -i http://localhost:3000/api/health/db
```

The architecture should report `s390x`. Confirm Compose reports PostgreSQL and backend healthy, the migration service exited successfully, and both health requests return `200`. From another machine, open `http://<server-public-ip>:<APP_PORT>`; the published demo currently uses port `80` and plain HTTP. Verify that the host firewall permits the chosen application port. PostgreSQL port `5432` is not published publicly.

## Local development

For host-based development, use Node.js 22 or later and npm. Start the database and apply the migration, then run the root workspace dev command:

```sh
cp .env.example .env
# Edit .env: replace placeholders; keep PGHOST=localhost and PGPORT=5433.
docker compose up -d postgres migrate
npm install
npm run dev
```

The frontend runs at <http://localhost:3000> and Vite proxies `/api` to Express at port `3001`. The API can also be reached directly at <http://localhost:3001`. The root dev script builds the shared package before starting the server and frontend watchers. PostgreSQL must be available because the server applies versioned migrations before listening. `SESSION_SECRET` enables registration and login. No shared evaluator username or password is configured.

To stop local development, stop the npm process with `Ctrl+C` and stop only the database services with `docker compose stop postgres`. Use `docker compose down` when you also want to remove the stopped Compose containers; the named volume remains.

## Environment variables and API keys

The only environment template is [.env.example](.env.example). Compose requires a configured database password. The backend requires a reachable PostgreSQL database and a valid `SESSION_SECRET` for account authentication. Existing unowned complaint rows are preserved by the migration without evaluator credentials. No paid OpenAI key, hosted LLM key or other third-party AI key is required; complaint extraction is local and rule based.

| Variable | Purpose | Required? | Example or default |
| --- | --- | --- | --- |
| `POSTGRES_DB` | Database initialized by the Compose PostgreSQL service | Optional in Compose | `nammafix` |
| `POSTGRES_USER` | PostgreSQL role created by the Compose image | Optional in Compose | `nammafix` |
| `POSTGRES_PASSWORD` | Database password for PostgreSQL and containerized backend | Required by Compose | Set a private strong value |
| `POSTGRES_PORT` | Host loopback port mapped to PostgreSQL `5432` | Optional | `5433` |
| `APP_PORT` | Host port for the Nginx frontend | Optional | `3000` |
| `PGHOST` | Host-process database hostname; Compose backend overrides to `postgres` | Optional | `localhost` locally; `postgres` inside Compose |
| `PGPORT` | Host-process PostgreSQL port; Compose backend overrides to `5432` | Optional | `5433` locally; `5432` inside Compose |
| `PGDATABASE` | Host-process database name | Optional | `nammafix` |
| `PGUSER` | Host-process PostgreSQL role | Optional | `nammafix` |
| `PGPASSWORD` | Host-process PostgreSQL password | Optional for local app start; needed to connect to the configured local DB | Keep equal to `POSTGRES_PASSWORD` |
| `PGCONNECT_TIMEOUT_MS` | Database connection timeout; server default is `2000` ms, Compose fallback is `5000` ms | Optional | `2000` locally |
| `SESSION_SECRET` | HMAC signing secret for session cookies; at least 32 bytes | Required for authentication | Generate privately, e.g. `openssl rand -hex 32` |
| `NODE_ENV` | Controls whether the session cookie receives `Secure` | Optional | Compose sets `development`; set `production` only behind HTTPS |
| `PORT` | Express listen port | Optional | `3001` |

`.env.example` contains placeholders only. `.env` is ignored by Git. Never publish credentials, private keys or generated session secrets in source control, issues, logs or screenshots. Replace the template's placeholder values before deploying.

## Testing and quality checks

The repository uses Vitest for shared extraction/schema tests, frontend logic and component tests, and backend API/authentication/database tests. Coverage includes the four language schemas, English/Hindi/Kannada/Marathi and mixed/transliterated extraction cases, missing and ambiguous locations, multiple categories, urgency, API validation, authentication, and frontend submission/edit/delete/history behavior.

From the repository root, run:

```sh
npm test
npm run typecheck
npm run build
```

`npm test` builds the shared package and runs Vitest. `npm run typecheck` checks the server and client after building shared types. `npm run build` builds shared, server and production client assets. Docker Compose deployment can be checked using the health commands above. A successful health check verifies service availability; it does not verify municipal delivery or resolution.

## Live deployment

**Live NammaFix hackathon demo:** [http://148.100.112.29](http://148.100.112.29)

The deployment is hosted on IBM LinuxONE Community Cloud with Ubuntu 24.04 and Docker Compose. It currently uses plain HTTP and shared evaluator authentication. It is a prototype demonstration, not a production-hardened public reporting service.

## Current limitations

- NammaFix is not integrated with government or municipal complaint-management systems. Saving a report here does not submit it to an authority or guarantee a response or resolution.
- No GPS capture or image upload is implemented.
- Category and location extraction use deterministic language-specific keywords and location cues. Unfamiliar phrasing, unclear names or multiple candidate locations may require clarification.
- Web Speech API support depends on the browser/device and its recognition service. Microphone permission, language availability and network conditions can affect voice input. Typing remains available.
- Complaint text is preserved in its entered language; arbitrary offline translation is not implemented.
- The public deployment still uses the older shared evaluator build until this local change is separately reviewed and deployed. The current source scopes complaints to individual accounts.
- The public demo uses HTTP with a development-mode session cookie so it can run without TLS for the hackathon. Do not reuse this deployment configuration for production.
- The current complaint API accepts the `saved_locally` prototype status. It does not provide live civic-body status or tracking updates.

These are explicit boundaries of the current prototype and provide clear areas for future evaluation and development.

## Proposed roadmap

The following are future proposals, not implemented features.

### Phase 1: Better multilingual understanding

- Evaluate locally hosted models using a runtime such as Ollama only if hardware and language coverage make it practical.
- Compare category, location and urgency quality against the current deterministic baseline.
- Validate structured outputs and retain deterministic extraction as a fallback.
- Measure model accuracy, memory usage, latency and compatibility on target hardware before selecting a deployment approach.

### Phase 2: Optional evidence and location assistance

- Explore secure complaint image uploads and evidence retention.
- Offer optional, consent-based GPS location assistance alongside the locality described by the resident.
- Let users review and correct location information and explain how location/evidence data is handled.

### Phase 3: Tracking and civic partnerships

- Consider a resident dashboard, notifications, historical reporting and analytics.
- Investigate official municipal interfaces, authorization, service availability, data-sharing agreements, costs and operating responsibilities.
- Build any status flow only after a verified operational integration exists; do not represent simulated states as municipal updates.

## Proposed pilot and impact evaluation

A possible future pilot could involve **approximately 100–200 residents across 2–3 selected Bengaluru neighbourhoods**. This is a proposal, not a completed deployment. The pilot could evaluate usability, language accessibility and the quality of captured complaint details, gather resident feedback, and explore conversations with community groups and relevant municipal stakeholders. Expansion should follow only after the pilot is assessed; no government or community partnership is claimed here.

Suggested **future evaluation metrics** include:

- Number of reports created and the percentage of users who complete the reporting flow.
- Category and location extraction accuracy, including the percentage of reports needing clarification.
- Usage by interface language and by voice versus typed input.
- Time required to create a report and resident-reported satisfaction.
- If a verified municipal integration is later established, delivery and status-update rates.

No pilot outcome or impact figure is claimed by this README.

## Team and acknowledgements

NammaFix was developed for the **Scaler × Wispr Flow Build for Bharat hackathon**. The repository does not currently document a verified contributor roster or individual roles, so this README does not assign names or titles.

## Repository guide

- [`client/`](client/) — React application, speech-recognition handling and frontend tests.
- [`server/`](server/) — Express API, authentication, PostgreSQL repository and migration.
- [`shared/`](shared/) — shared TypeScript types, Zod schemas, deterministic extraction and tests.
- [`deploy/nginx.conf`](deploy/nginx.conf) — SPA serving and `/api` reverse proxy configuration.
- [`Dockerfile`](Dockerfile) and [`docker-compose.yml`](docker-compose.yml) — multi-stage image build and service deployment.
- [`.env.example`](.env.example) — placeholder environment configuration; copy it to a private `.env` for local use.
