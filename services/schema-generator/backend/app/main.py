from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware
from app.config.settings import settings
from app.api.routes import router as api_router
from app.mcp.server import mcp
from app.database import init_db, close_db
from app.security import verify_admin_token

# Mounted Starlette applications do not have their lifespan run by FastAPI.
# Create the MCP transport once and run its session manager from FastAPI's
# lifespan so streamable HTTP requests have an initialized task group.
mcp_http_app = mcp.streamable_http_app(streamable_http_path="/")


@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    try:
        async with mcp.session_manager.run():
            yield
    finally:
        await close_db()


app = FastAPI(
    title="Property Schema Generator",
    description="AI-powered property schema generation with human approval workflow",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS.split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def authenticate_mcp(request: Request, call_next):
    if request.url.path == "/mcp" or request.url.path.startswith("/mcp/"):
        scheme, _, token = request.headers.get("Authorization", "").partition(" ")
        if scheme.lower() != "bearer":
            return JSONResponse({"detail":"Authentication required"}, status_code=401)
        try:
            verify_admin_token(token)
        except HTTPException as exc:
            return JSONResponse({"detail": exc.detail}, status_code=exc.status_code, headers=exc.headers)
    return await call_next(request)


app.include_router(api_router)
app.mount("/mcp", mcp_http_app)


@app.get("/")
async def root():
    return {
        "name": "Property Schema Generator",
        "version": "1.0.0",
        "description": "AI-powered property schema generation with human approval workflow",
        "docs": "/docs",
        "mcp": "/mcp",
    }


@app.get("/health")
async def health():
    return {"status": "ok"}


__all__ = ["app"]
