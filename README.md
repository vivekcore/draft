<div align="center">
  <h1>Draft</h1>
  <p><strong>A real-time collaborative canvas for sketching ideas together.</strong></p>

  <p>
    <a href="#screenshots">Screenshots</a> •
    <a href="#features">Features</a> •
    <a href="#tech-stack">Tech Stack</a> •
    <a href="#local-development">Local Development</a> •
    <a href="#deployment">Deployment</a> •
    <a href="#project-structure">Project Structure</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Next.js-16-000000?logo=next.js" alt="Next.js 16">
    <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?logo=typescript" alt="TypeScript">
    <img src="https://img.shields.io/badge/Express-5-000000?logo=express" alt="Express">
    <img src="https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma" alt="Prisma">
    <img src="https://img.shields.io/badge/PostgreSQL-Neon-316192?logo=postgresql" alt="PostgreSQL">
    <img src="https://img.shields.io/badge/Turborepo-2-EF4444?logo=turborepo" alt="Turborepo">
  </p>
</div>

Draft is a real-time collaborative whiteboard built with a modern monorepo
architecture. Sketch privately in the browser, share a room with a link, and
draw on the same canvas with your team.

## Screenshots

### Landing page

![Draft landing page](apps/draft-fe/public/home.png)

### Collaborative canvas

![Draft collaborative canvas with drawing tools, style panel, people panel, and live chat](apps/draft-fe/public/canvas.png)

## Features

- **Direct on-canvas text** — click with the text tool and type exactly where
  you want. `Enter` commits, `Shift + Enter` adds a line, and `Escape` cancels.
- **Font selection** — choose Sans, Serif, Mono, or Handwritten per text shape.
- **Local workspace** — projects are saved privately in the browser with
  IndexedDB (Dexie).
- **Collaborative rooms** — shareable room links, live presence, chat, and
  real-time canvas sync over WebSockets.
- **People panel** — collapsible participant list with owner controls and a
  badge for new joins.
- **Shape ownership labels** — every shape is attributed to its creator.
- **Color-blind-friendly palette** — accessible drawing colors and stroke styles.
- **Drawing tools** — rectangle, ellipse, triangle, diamond, line, arrow,
  freehand pencil, eraser, text, undo/redo, and keyboard shortcuts.
- **Persistence** — local projects stay in the browser; room shapes and chat
  are stored in PostgreSQL.

## Tech Stack

| Layer          | Technology                                |
| -------------- | ----------------------------------------- |
| **Frontend**   | Next.js 16, React 19, Tailwind CSS v4     |
| **REST API**   | Express 5                                 |
| **WebSockets** | ws (Node.js)                              |
| **Auth**       | JSON Web Tokens (JWT)                     |
| **Validation** | Zod v4                                    |
| **Database**   | PostgreSQL (Neon + Prisma ORM v7)         |
| **Language**   | TypeScript                              |
| **Monorepo**   | Turborepo v2 + pnpm 12                    |

## Architecture

```
Client (Next.js)  ──HTTP──▶  http-backend (Express :8000)
      │
      └────────────WS──────▶  ws-backend (WebSocket :8080)
                                    │
                                    ▼
                              PostgreSQL
```

- The Next.js frontend talks to the Express API for guest sessions, rooms,
  shapes, and chat history.
- The WebSocket server authenticates sockets with the same JWT secret as the
  HTTP backend, broadcasts room events, and persists room data.
- Both backends expose a `GET /health` endpoint for platform health checks.
- When `REDIS_URL` is configured, WebSocket servers fan out room events,
  presence, kicks, and room-end notices through Redis pub/sub so multiple
  instances stay in sync. Without Redis, the WebSocket server falls back to
  single-instance in-memory delivery.
- Local projects are stored only in the user's browser. Collaborative rooms
  require PostgreSQL.

## Local Development

### Prerequisites

- Node.js >= 20.9.0
- pnpm 12 (`npm install -g pnpm@12.26.0`)
- PostgreSQL (local or a Neon serverless connection string)
- Redis (optional for local single-instance development; required when running
  multiple WebSocket instances)

### Installation

```sh
git clone <repo-url>
cd draft
pnpm install
```

### Environment Variables

Copy each example file and fill in the values:

```sh
cp apps/draft-fe/.env.example apps/draft-fe/.env.local
cp apps/http-backend/.env.example apps/http-backend/.env
cp apps/ws-backend/.env.example apps/ws-backend/.env
cp packages/db/.env.example packages/db/.env
```

`apps/draft-fe/.env.local`:

```env
NEXT_PUBLIC_BACKEND_URL=http://localhost:8000/api/v1
NEXT_PUBLIC_WS_URL=ws://localhost:8080
NEXT_PUBLIC_SITE_URL=http://localhost:4000
```

`apps/http-backend/.env`:

```env
NODE_ENV=development
PORT=8000
FRONTEND_URL=http://localhost:4000
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
JWT_SECRET=your-secret-key
SALT_ROUNDS=10
DATABASE_URL=postgresql://...
```

`apps/ws-backend/.env`:

```env
NODE_ENV=development
PORT=8080
JWT_SECRET=your-secret-key
DATABASE_URL=postgresql://...
# Optional locally; required when running multiple WebSocket instances.
REDIS_URL=redis://localhost:6379
```

> The HTTP and WebSocket backends must use the same `JWT_SECRET`.

### Database

Run Prisma migrations to create the schema:

```sh
pnpm --filter @repo/db migrate:dev
```

For production, apply committed migrations without prompts:

```sh
pnpm db:migrate
```

### Development

```sh
pnpm dev
```

This starts:

- **Frontend** → [http://localhost:4000](http://localhost:4000)
- **HTTP Backend** → [http://localhost:8000](http://localhost:8000) (`/health`)
- **WebSocket Backend** → [ws://localhost:8080](ws://localhost:8080) (`/health`)

### Production Build

```sh
pnpm build
```

This compiles the shared packages, the Next.js frontend, and both Node
backends. Start each service with:

```sh
pnpm start:web
pnpm start:http
pnpm start:ws
```

## Deployment

Draft is three deployable services plus PostgreSQL and (for multiple
WebSocket instances) Redis:

Commands below run from the repository root:

| Service      | Build command                                    | Start command                       | Health check |
| ------------ | ------------------------------------------------ | ----------------------------------- | ------------ |
| Frontend     | `pnpm install --frozen-lockfile && pnpm --filter draft-fe build` | `pnpm --filter draft-fe start` | `/` |
| HTTP API     | `pnpm install --frozen-lockfile && pnpm exec turbo run build --filter=http-backend` | `pnpm --filter http-backend start` | `/health` |
| WebSocket    | `pnpm install --frozen-lockfile && pnpm exec turbo run build --filter=ws-backend` | `pnpm --filter ws-backend start` | `/health` |

> Monorepo workspace packages are resolved through the repository root. On
> Vercel you can set the project Root Directory to `apps/draft-fe` (Vercel
> detects the pnpm workspace and installs from the root), or run the commands
> above from the repository root. On Render/Railway, use the repository root for
> all three services.

### 1. Database

Provision PostgreSQL (Neon, Supabase, Render PostgreSQL, RDS, etc.) and add
`DATABASE_URL` to both backend services. Run migrations as a release/pre-deploy
step:

```sh
DATABASE_URL=postgresql://... pnpm db:migrate
```

### 2. HTTP backend

Deploy the Express API as a web service. Required environment variables:

| Variable       | Example                                      |
| -------------- | -------------------------------------------- |
| `NODE_ENV`     | `production`                                 |
| `PORT`         | `8000` (most platforms inject `PORT`)        |
| `FRONTEND_URL` | `https://draft.example.com` (comma-separated allowed origins) |
| `JWT_SECRET`   | long random secret                           |
| `SALT_ROUNDS`  | `10`                                         |
| `DATABASE_URL` | `postgresql://...`                           |

The service listens on `0.0.0.0` and supports `SIGTERM` for graceful shutdown.
Set `FRONTEND_URL` to every origin that will call the API.

### 3. WebSocket backend

Deploy the WebSocket server as a separate service with the same `JWT_SECRET`
and `DATABASE_URL`. Required variables:

| Variable       | Example                                      |
| -------------- | -------------------------------------------- |
| `NODE_ENV`     | `production`                                 |
| `PORT`         | `8080` (most platforms inject `PORT`)        |
| `JWT_SECRET`   | same secret as the HTTP backend              |
| `DATABASE_URL` | `postgresql://...`                           |
| `REDIS_URL`    | `redis://user:password@host:6379/0` (recommended; enables pub/sub fan-out across instances) |

Alternatively set `REDIS_HOST`, `REDIS_PORT`, `REDIS_USERNAME`,
`REDIS_PASSWORD`, and `REDIS_DB`. When no Redis config is provided, the server
runs in single-instance in-memory mode.

It exposes `GET /health` over HTTP and upgrades WebSocket connections on the
same port. Use a platform that supports WebSockets (Render Web Service,
Railway, Fly.io, etc.). With Redis configured, scale horizontally or attach
multiple instances to the same Redis and all room events, presence, kicks, and
room-end notices propagate across them.

### 4. Frontend

Deploy the Next.js app (Vercel or any Node host). `NEXT_PUBLIC_*` variables are
inlined at build time, so set them **before** building. If your host runs the
build from inside `apps/draft-fe`, install from the repository root first
(`cd ../.. && pnpm install --frozen-lockfile`):

| Variable                 | Production example                          |
| ------------------------ | ------------------------------------------- |
| `NEXT_PUBLIC_BACKEND_URL` | `https://draft-api.example.com/api/v1`      |
| `NEXT_PUBLIC_WS_URL`      | `wss://draft-ws.example.com`                |
| `WS_BACKEND_URL`          | `wss://draft-ws.example.com` (optional runtime override; avoids rebuild) |
| `NEXT_PUBLIC_SITE_URL`    | `https://draft.example.com`                 |

> If the frontend and WebSocket backend are deployed separately (for example
> Vercel + Render), `NEXT_PUBLIC_WS_URL` / `WS_BACKEND_URL` must point to the
> public WebSocket service URL (`wss://<ws-service>.onrender.com`), not the
> Vercel domain. `https://` values are normalized to `wss://` automatically.

### Docker

Each service has a `Dockerfile` that uses the repository root as the build
context (required for pnpm workspaces).

```sh
# Frontend (public env vars are baked in at build time)
docker build -f apps/draft-fe/Dockerfile \
  --build-arg NEXT_PUBLIC_BACKEND_URL=https://draft-api.example.com/api/v1 \
  --build-arg NEXT_PUBLIC_WS_URL=wss://draft-ws.example.com \
  --build-arg NEXT_PUBLIC_SITE_URL=https://draft.example.com \
  -t draft-web .

# HTTP API
docker build -f apps/http-backend/Dockerfile -t draft-http .

# WebSocket server
docker build -f apps/ws-backend/Dockerfile -t draft-ws .
```

Run the containers with the same environment variables listed above. Run
`pnpm db:migrate` (or the migration command in a one-off container) before
starting a new release.

## Project Structure

```
draft/
├── apps/
│   ├── draft-fe/            # Next.js 16 frontend
│   ├── http-backend/        # Express REST API (auth, rooms, shapes, chat)
│   └── ws-backend/          # WebSocket server (real-time sync + chat)
├── packages/
│   ├── common/              # Shared Zod schemas & types (compiled to dist/)
│   ├── db/                  # Prisma schema, migrations & client
│   ├── ui/                  # Shared UI components
│   ├── eslint-config/       # Shared ESLint configs
│   └── typescript-config/   # Shared TypeScript configs
├── turbo.json               # Turborepo pipeline
├── pnpm-workspace.yaml      # pnpm workspace config
└── package.json             # Root scripts
```

## License

MIT
