# Navig8 EFac: Project File Structure

Monorepo. Client-server, three-tier. Frontend uses MVVM, backend uses layered architecture.
The Property Schema Generator is an existing, separate service that lives in `services/schema-generator/` (copied in as-is, or added as a Git submodule). The main backend talks to it only over REST through a gateway. Its code is never mixed into `backend/` or `frontend/`.

```
navig8-efac/
├── README.md
├── docker-compose.yml                 # frontend, backend, postgres, mongo, schema-generator-backend/frontend
├── docker-compose.prod.yml
├── .env.example
├── .gitignore
├── .github/
│   └── workflows/
│       ├── ci.yml                     # main system: lint, test, build on every PR
│       ├── ci-schema-generator.yml    # runs only when services/schema-generator/** changes
│       └── deploy.yml                 # build images, tag with commit SHA, push to GHCR, SSH deploy
├── docs/
│   ├── ARCHITECTURE.md                # diagrams (Mermaid)
│   ├── diagrams/                      # *.mmd sources
│   ├── api/                           # exported OpenAPI spec
│   └── adr/                           # architecture decision records
│
├── backend/                           # FastAPI, layered
│   ├── Dockerfile                     # python:3.11-slim
│   ├── pyproject.toml / requirements.txt
│   ├── alembic.ini
│   ├── alembic/
│   │   └── versions/                  # database migrations
│   ├── app/
│   │   ├── main.py                    # app factory, router registration, middleware
│   │   ├── core/                      # cross-cutting
│   │   │   ├── config.py              # settings from env
│   │   │   ├── security.py            # JWT, password hashing
│   │   │   ├── logging.py
│   │   │   ├── errors.py              # exception types and handlers
│   │   │   └── deps.py                # current_user, require_role
│   │   │
│   │   ├── api/                       # LAYER 1: presentation (HTTP only)
│   │   │   ├── v1/
│   │   │   │   ├── router.py
│   │   │   │   ├── auth.py
│   │   │   │   ├── assets.py
│   │   │   │   ├── asset_types.py
│   │   │   │   ├── bookings.py
│   │   │   │   ├── locations.py
│   │   │   │   ├── tags.py
│   │   │   │   ├── schema_import.py   # admin: list/preview/import from generator
│   │   │   │   ├── external.py        # gym, auditorium, library access
│   │   │   │   └── reports.py
│   │   │   └── schemas/               # request/response DTOs (Pydantic)
│   │   │       ├── asset.py
│   │   │       ├── asset_type.py
│   │   │       ├── booking.py
│   │   │       ├── user.py
│   │   │       └── schema_import.py
│   │   │
│   │   ├── services/                  # LAYER 2: use cases, orchestration
│   │   │   ├── auth_service.py
│   │   │   ├── asset_service.py
│   │   │   ├── asset_type_service.py
│   │   │   ├── booking_service.py
│   │   │   ├── search_service.py
│   │   │   ├── schema_import_service.py
│   │   │   ├── report_service.py
│   │   │   └── notification_service.py
│   │   │
│   │   ├── domain/                    # LAYER 3: entities, rules, interfaces
│   │   │   ├── entities/
│   │   │   │   ├── asset.py
│   │   │   │   ├── asset_type.py
│   │   │   │   ├── attribute_definition.py
│   │   │   │   ├── booking.py
│   │   │   │   ├── location.py
│   │   │   │   ├── tag.py
│   │   │   │   ├── user.py
│   │   │   │   └── maintenance_record.py
│   │   │   ├── rules/
│   │   │   │   ├── booking_rules.py   # overlap, lead time, role limits
│   │   │   │   └── attribute_validator.py
│   │   │   ├── asset_type_registry.py # validate and register asset types
│   │   │   ├── json_schema_mapper.py  # JSON Schema -> AssetTypeDraft
│   │   │   └── interfaces/            # ports implemented by infrastructure
│   │   │       ├── asset_repository.py
│   │   │       ├── asset_type_repository.py
│   │   │       ├── booking_repository.py
│   │   │       ├── user_repository.py
│   │   │       ├── schema_generator_gateway.py
│   │   │       └── external_system_gateway.py
│   │   │
│   │   └── infrastructure/            # LAYER 4: data access and adapters
│   │       ├── db/
│   │       │   ├── session.py
│   │       │   ├── models.py          # SQLAlchemy ORM models
│   │       │   └── repositories/
│   │       │       ├── sql_asset_repository.py
│   │       │       ├── sql_asset_type_repository.py
│   │       │       ├── sql_booking_repository.py
│   │       │       └── sql_user_repository.py
│   │       ├── gateways/
│   │       │   ├── http_schema_generator_gateway.py
│   │       │   ├── gym_gateway.py
│   │       │   ├── auditorium_gateway.py
│   │       │   └── library_gateway.py
│   │       └── audit/
│   │           └── audit_log_store.py
│   └── tests/
│       ├── unit/                      # domain rules, services with fake repos
│       ├── integration/               # repositories against test Postgres
│       ├── api/                       # endpoint tests
│       └── conftest.py
│
├── services/
│   └── schema-generator/              # EXISTING project, kept in its own layout (or Git submodule)
│       ├── README.md
│       ├── docker-compose.override.yml  # optional: run the generator alone
│       ├── backend/                   # FastAPI + MongoDB + MCP server
│       │   ├── Dockerfile
│       │   ├── requirements.txt
│       │   ├── run_server.py
│       │   ├── .env.example
│       │   ├── app/
│       │   │   ├── api/               # FastAPI routes
│       │   │   ├── services/          # business logic
│       │   │   ├── providers/         # LLM providers (LiteLLM + OpenRouter)
│       │   │   ├── models/            # Pydantic models
│       │   │   ├── security/          # auth, authorization
│       │   │   ├── config/            # settings
│       │   │   └── main.py
│       │   └── test_*.py
│       └── frontend/                  # React + Vite + React Router
│           ├── Dockerfile
│           ├── .env.example
│           ├── package.json
│           └── src/
│               ├── pages/
│               ├── components/
│               ├── context/
│               ├── services/
│               └── types/
│
└── frontend/                          # React + TypeScript + Vite, MVVM
    ├── Dockerfile                     # node build stage, nginx:alpine serve stage
    ├── nginx.conf
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── cypress/
    │   └── e2e/
    └── src/
        ├── main.tsx
        ├── app/
        │   ├── App.tsx
        │   ├── routes.tsx
        │   └── providers/             # auth, query client, theme
        ├── shared/
        │   ├── api/
        │   │   ├── httpClient.ts      # base client, token handling
        │   │   └── errors.ts
        │   ├── components/            # Button, Table, Modal, DynamicForm
        │   ├── hooks/
        │   ├── types/
        │   └── utils/
        └── features/                  # one folder per feature, MVVM inside
            ├── auth/
            │   ├── views/             # LoginPage.tsx
            │   ├── viewmodels/        # useLoginViewModel.ts
            │   └── models/            # authApi.ts, auth.types.ts
            ├── assets/
            │   ├── views/             # AssetSearchPage, AssetDetailPage
            │   ├── viewmodels/        # useAssetSearchViewModel.ts
            │   └── models/            # assetApi.ts, asset.types.ts
            ├── bookings/
            │   ├── views/             # BookingFormPage, MyBookingsPage
            │   ├── viewmodels/
            │   └── models/
            ├── admin/
            │   ├── views/             # AdminDashboard, BookingApprovalPage,
            │   │                      # AssetManagementPage, SchemaImportPage
            │   ├── viewmodels/        # useSchemaImportViewModel.ts, ...
            │   └── models/            # schemaImportApi.ts, assetTypeApi.ts
            ├── reports/
            │   ├── views/
            │   ├── viewmodels/
            │   └── models/
            └── external/              # gym, auditorium, library links
                ├── views/
                ├── viewmodels/
                └── models/
```

## Dependency rules

Backend (dependencies point downward only):
- `api` may import `services` and `api/schemas`. Never `infrastructure`.
- `services` may import `domain`. Never `api` or concrete `infrastructure` classes.
- `domain` imports nothing from the other layers. It defines interfaces (`domain/interfaces`).
- `infrastructure` implements `domain/interfaces`. Wiring happens in `core/deps.py`.

Frontend (MVVM):
- `views` contain only rendering and event wiring. No API calls, no business logic.
- `viewmodels` (custom hooks or stores) hold state and commands. They call `models`.
- `models` hold API clients and types. They know nothing about React components.
- `features/*` must not import from each other. Shared code goes in `shared/`.

Service boundary (main system <-> schema generator):
- The only coupling is `infrastructure/gateways/http_schema_generator_gateway.py` calling the generator's REST API (`GET /api/v1/schemas`, `GET /api/v1/schemas/{id}/export`) with a service account.
- Nothing in `backend/` imports code from `services/schema-generator/`, and the reverse. They share no database: the main system uses PostgreSQL, the generator uses MongoDB.
- The generator keeps its own login, roles (User, Approver, Admin) and UI. Admins design and approve schemas there, then import them from the main admin portal.
- Do not refactor the generator into the layered or MVVM structure. Those rules apply to `backend/` and `frontend/` only.

## Ports and environment (local Compose)

| Service | Container port | Host port |
|---|---|---|
| frontend (main) | 80 | 5173 |
| backend (main) | 8000 | 8000 |
| postgres | 5432 | 5432 |
| schema-generator-backend | 8000 | 8001 |
| schema-generator-frontend | 80 | 5174 |
| mongo | 27017 | 27017 |

Main backend `.env` additions:
```
SCHEMA_GENERATOR_BASE_URL=http://schema-generator-backend:8000/api/v1
SCHEMA_GENERATOR_USERNAME=<service account>
SCHEMA_GENERATOR_PASSWORD=<secret>
```
