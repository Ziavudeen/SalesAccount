"""The FastAPI app. Uvicorn runs it with `--factory backend.main:create_app`."""

from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from backend import seed
from backend.config import get_settings
from backend.db import make_engine
from backend.errors import NotFound, RuleBroken
from backend.routers import activities, contacts, dashboard, deals, organizations, pipeline
from backend.routers import settings as settings_router


def create_app(
    db_path: Path | str | None = None,
    *,
    load_sample_if_new: bool = True,
    test_mode: bool | None = None,
) -> FastAPI:
    config = get_settings()
    engine = make_engine(db_path if db_path is not None else config.db_path)

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        # Create the tables, and load the sample data when the database is new (SMP-1).
        seed.prepare(engine, load_sample_if_new=load_sample_if_new)
        yield
        engine.dispose()

    app = FastAPI(
        title="Accountable",
        lifespan=lifespan,
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
    )
    app.state.engine = engine

    @app.exception_handler(NotFound)
    async def not_found(_request: Request, error: NotFound):
        return JSONResponse({"detail": error.detail}, status_code=404)

    @app.exception_handler(RuleBroken)
    async def rule_broken(_request: Request, error: RuleBroken):
        return JSONResponse({"detail": error.detail, "code": error.code}, status_code=409)

    for router in (
        organizations.router,
        contacts.router,
        pipeline.router,
        deals.router,
        activities.router,
        dashboard.router,
        settings_router.router,
    ):
        app.include_router(router, prefix="/api")

    if config.test_mode if test_mode is None else test_mode:
        from backend.routers import testing

        app.include_router(testing.router, prefix="/api")

    return app

