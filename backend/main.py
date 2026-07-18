from __future__ import annotations

from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import settings
from database import Base, engine
from routers.v1.meetings import router as meetings_router
from routers.v1.participants import router as participants_router
from routers.v1.users import router as users_router
from routers.v1.auth import router as auth_router
from routers.v1.ws import router as ws_router
from seed import seed_database


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    """Application lifespan: create tables and seed data on startup."""

    Base.metadata.create_all(bind=engine)
    seed_database()
    yield


app = FastAPI(
    title="Kite API",
    description="Video conferencing API",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL, "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(meetings_router, prefix=settings.API_V1_PREFIX)
app.include_router(participants_router, prefix=settings.API_V1_PREFIX)
app.include_router(users_router, prefix=settings.API_V1_PREFIX)
app.include_router(auth_router, prefix=settings.API_V1_PREFIX)
app.include_router(ws_router, prefix=settings.API_V1_PREFIX)


# Health check
@app.get("/")
def health_check() -> dict[str, str]:
    """Root health-check endpoint."""

    return {"app": "Kite API", "status": "running"}
