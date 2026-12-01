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
├── docker-compose.yml         # Local dev: frontend, backend, postgres, mongo, generator-backend, generator-frontend
├── docker-compose.prod.yml    # Production overrides
└── .github/workflows/         # CI, generator CI, deploy
```

## Ports (local Compose)

| Service | Container | Host |
|---------|-----------|------|
| Main Frontend | 80 | 5173 |
| Main Backend | 8000 | 8000 |
| PostgreSQL | 5432 | 5432 |
| Schema Generator Backend | 8000 | 8001 |
| MongoDB | 27017 | 27017 |

## Quick Start

```bash
# 1. Copy env template
cp .env.example .env

# 2. Set the database credentials and separate random JWT_SECRET_KEY and GENERATOR_SECRET_KEY values in .env.
# Set AI_API_KEY in services/schema-generator/backend/.env to enable live generation.
# 3. Start everything
docker compose up --build

# 4. Open
# - Main frontend:     http://localhost:5173
# - Main backend API:  http://localhost:8000/docs
# - Generator API:     http://localhost:8001/docs
```

Use Docker Compose 2.24.4 or later. The generator reads `AI_API_KEY`, `AI_PROVIDER`, and `AI_MODEL` from its optional `services/schema-generator/backend/.env` at container startup. For an OpenRouter setup that uses only the root `.env`, set `OPENROUTER_API_KEY` there. The main UI uses the live backend through its `/api` proxy.

Students can register from the main sign-in screen. Create the first administrator from a terminal. The command prompts for a password.

```bash
docker compose exec backend python -m app.manage admin@example.edu
```

Sign in as the administrator, open **Admin**, create an asset type, then add an asset under **Asset Management**. Students can find the asset, open its details and request a time slot. Administrators review requests under **Booking Approvals**. Pending, negotiating and approved requests reserve the interval until cancellation or rejection.

Sign in with the main system administrator account to generate, approve, reject, and import schemas under **Admin → Schema Generation**. **Admin → Schema Import** also supports previewing approved schemas. Compose passes `GENERATOR_SECRET_KEY` to both backends for internal requests. Generate it with `python -c "import secrets; print(secrets.token_hex(32))"`. Existing generator account variables can be removed from your local environment files.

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

- **CI** (`ci.yml`): lint + type-check + test + build on every PR (main system)
- **Generator CI** (`ci-schema-generator.yml`): path-filtered, runs only when `services/schema-generator/**` changes
- **Deploy** (`deploy.yml`): builds SHA-tagged images, pushes to GHCR, SSH deploys, rollback command documented

## Deployment and recovery

The deployment workflow publishes three container images tagged with the commit SHA. Provision the server checkout and its `.env` in `/opt/navig8-efac`, grant the deployment account permission to pull the images, and configure the repository SSH secrets. The production override requires Docker Compose 2.24.4 or newer.

To redeploy an earlier release, set `IMAGE_PREFIX` to the GHCR repository prefix and `IMAGE_TAG` to the previous SHA. Run `docker compose -f docker-compose.yml -f docker-compose.prod.yml pull` followed by `docker compose -f docker-compose.yml -f docker-compose.prod.yml up -d --no-build`. Check database compatibility before rolling back across a migration. Back up PostgreSQL with `pg_dump` and the schema generator database with `mongodump` before a production upgrade.

## License

Proprietary — Faculty of Engineering, University of Sri Jayewardenepura.
