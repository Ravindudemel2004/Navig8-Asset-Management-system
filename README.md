# Navig8 EFac Digital Infrastructure Platform

Unified platform for cataloguing, discovering, and booking Faculty of Engineering assets (departments, lecture halls, labs, common areas, library, gym, auditorium, car service, computer rooms).

## Stack

| Layer | Technology |
|-------|------------|
| Frontend | React 19 + TypeScript + Vite, Axios, React Router |
| Backend | Python 3.11+, FastAPI, SQLAlchemy 2 + Alembic, Pydantic v2, pytest |
| Database | PostgreSQL (main), MongoDB (schema generator only) |
| DevOps | Docker multi-stage, Docker Compose, GitHub Actions, GHCR, SSH deploy |
| Architecture | Client–server, three-tier (presentation, application, data) |
| Frontend pattern | MVVM (Views + ViewModels + Models) |
| Backend pattern | Layered (`api` → `services` → `domain` ← `infrastructure`) |

## Repository Layout

```
navig8-efac/
├── backend/                   # FastAPI main system
├── frontend/                  # React + Vite (MVVM)
├── services/schema-generator/ # Existing Property Schema Generator (FastAPI + Mongo + React)
├── start.ps1                  # Local Docker activation
├── docker-compose.yml         # Main app, schema generator, PostgreSQL, and MongoDB
├── docker-compose.prod.yml    # Production overrides
└── .github/workflows/         # CI, generator CI, deploy
```

## Quick Start

Install Docker Desktop or Docker Engine in Linux-container mode with Docker Compose 2.24.4 or later. On macOS or Linux, install PowerShell (`pwsh`) to run the same startup script as CI.

From the repository root after cloning or pulling:

```powershell
# Windows
powershell -NoProfile -ExecutionPolicy Bypass -File .\start.ps1

# macOS or Linux
pwsh -File ./start.ps1
```

The script creates an ignored `.env.docker` with random local credentials and signing keys. Docker builds the apps, initializes PostgreSQL and MongoDB in named volumes, applies the PostgreSQL Alembic migrations, and creates the MongoDB collections and indexes in `property_schemas`. The script waits for all services to become healthy.

On upgrade, PostgreSQL enforces the department and room rules for new assignments. Existing assets without a room stay visible until an admin assigns one. The generator updates stored proposals and approved schemas in MongoDB to include **Supported work** and records the completed update in `schema_migrations`.

| Service | Default local address |
|---|---|
| Main app | `http://localhost:5173` |
| Main API docs | `http://localhost:8000/docs` |
| Generator API docs | `http://localhost:8001/docs` |
| PostgreSQL and MongoDB | Internal to the Docker network |

Rerun the script after pulling updates. Keep `.env.docker` with its volumes because changing database credentials in the file does not change existing database users. The Docker databases are separate from any databases already running directly on your computer. If a host port is occupied, change `NAVIG8_FRONTEND_PORT`, `NAVIG8_API_PORT`, or `NAVIG8_GENERATOR_PORT` in `.env.docker` and rerun the script. For an existing Compose installation that used `.env`, continue using that file and its original database credentials with `docker compose up --build --wait`.

Students can register on the sign-in screen. Create the first administrator with the following command. It prompts for a password.

```bash
docker compose --env-file .env.docker exec backend python -m app.manage admin@example.edu
```

You can also pass `-AdminEmail admin@example.edu` to `start.ps1` to run that command after startup. To stop the stack while retaining data, run `docker compose --env-file .env.docker down`.

For live schema generation, set `OPENROUTER_API_KEY` in `.env.docker` and rerun the script. You can also configure `AI_API_KEY`, `AI_PROVIDER`, and `AI_MODEL` in the optional `services/schema-generator/backend/.env`.

Sign in as the administrator and open **Admin → Departments & Rooms**. Create a department, then add a lab, lecture room, or study room under it. Create or import an asset type, then add an asset in **Asset Management** and select its room. Students can browse departments and rooms from **Home**, open asset details, and request a time slot. Administrators review requests under **Booking Approvals**. Pending, negotiating and approved requests reserve the interval until cancellation or rejection.

Sign in with the main system administrator account to generate, approve, reject, and import schemas under **Admin → Schema Generation**. **Admin → Schema Import** supports previewing approved schemas.

Configure `VITE_GYM_URL`, `VITE_AUDITORIUM_URL` and `VITE_LIBRARY_URL` in the main backend environment to enable the corresponding campus portals.

## Environment Variables

See `.env.example` for all required variables. Key ones for the main backend:

```env
DATABASE_URL=postgresql+psycopg://postgres:postgres@postgres:5432/navig8
SCHEMA_GENERATOR_BASE_URL=http://schema-generator-backend:8000/api/v1
GENERATOR_SECRET_KEY=your-generated-internal-signing-key
JWT_SECRET_KEY=changeme-in-production
```

## Development

### Use an existing PostgreSQL database

Set `DATABASE_URL` in the root `.env` to `postgresql+psycopg://USER:PASSWORD@HOST:5432/navig8` with your PostgreSQL credentials. Use `127.0.0.1` for a backend running directly on your machine, `host.docker.internal` for a Docker Desktop container connecting to PostgreSQL on your machine, or `postgres` for the Compose-managed database. URL-encode special characters in the username or password.

When using an existing database with Docker Compose, start the stack with `docker compose -f docker-compose.yml -f docker-compose.external-db.yml up --build`. This keeps the bundled PostgreSQL service out of the stack. Compose runs migrations when the backend starts.

For a backend running directly on your machine, apply the migrations from the `backend` directory with `python -m alembic upgrade head`. The migrations and the application use the same connection settings.

From `backend`, run `python -m app.serve` to start the local API on port 8000. This launcher selects a Psycopg-compatible event loop on Windows.

### Backend (inside container or local venv)

```bash
cd backend
pip install -r requirements.txt ruff black mypy
ruff check .
black --check .
mypy .
pytest -v
```

### Frontend

```bash
cd frontend
npm ci
npm run lint
npm run build
```

### Schema Generator

```bash
cd services/schema-generator/backend
pip install -r requirements.txt pytest pytest-asyncio
# Run with a local MongoDB instance. Tests use a disposable database.
python -m pytest tests

```

## API Documentation

OpenAPI spec served at `/docs` (Swagger UI) and `/redoc` (ReDoc) when backend runs. Exported to `docs/api/openapi.json` in CI.

## Architecture

See `docs/ARCHITECTURE.md` for Mermaid diagrams (class, sequence, overview).

## CI / CD

- **Docker CI** (`ci-docker.yml`): starts a clean stack using `start.ps1`, checks the PostgreSQL upgrade and MongoDB migration, and exercises schema import, room assignment, task search, and booking analytics.
- **CI** (`ci.yml`): lint, type checks, tests, and frontend build for the main system.
- **Generator CI** (`ci-schema-generator.yml`): path-filtered, runs only when `services/schema-generator/**` changes
- **Deploy** (`deploy.yml`): builds SHA-tagged images, pushes to GHCR, SSH deploys, rollback command documented

## Deployment and recovery

The deployment workflow publishes three container images tagged with the commit SHA. Provision the server checkout and its `.env` in `/opt/navig8-efac`, grant the deployment account permission to pull the images, and configure the repository SSH secrets. The production override requires Docker Compose 2.24.4 or newer.

To redeploy an earlier release, set `IMAGE_PREFIX` to the GHCR repository prefix and `IMAGE_TAG` to the previous SHA. Run `docker compose -f docker-compose.yml -f docker-compose.prod.yml pull` followed by `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --no-build`. Check database compatibility before rolling back across a migration. Back up PostgreSQL with `pg_dump` and the schema generator database with `mongodump` before a production upgrade.

## License

Proprietary — Faculty of Engineering, University of Sri Jayewardenepura.
