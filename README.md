# NammaFix

Multilingual, voice-first civic complaint reporting for English, Hindi, and Kannada. This repository is being built in phases; the current foundation includes the React/Vite client, shared validation/types, and an Express health endpoint.

## Requirements

- Node.js 22 or later and npm
- Docker Engine with Docker Compose (for container use)

No API keys or `.env` file are required.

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

## Docker (planned)

Docker Compose files will be added in a later implementation phase. The commands below describe the planned run interface and are not available yet.

```sh
docker compose up --build
```

The app listens on port 3000. Compose persists application data in the `nammafix-data` named volume. Stop containers while retaining data with `docker compose down`; `docker compose down -v` also deletes the volume.

## IBM LinuxONE

Build and run on the LinuxONE host using its native `s390x` architecture:

```sh
docker info --format '{{.Architecture}}'
docker compose build
docker compose up -d
docker compose ps
curl -fsS http://localhost:3000/api/health
```

The Compose service will not pin a platform, allowing Docker to select the matching Debian-based Node image variant.
