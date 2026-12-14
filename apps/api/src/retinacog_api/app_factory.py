"""FastAPI application factory."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.errors import register_exception_handlers
from .api.middleware import MaxRequestSizeMiddleware, RequestContextMiddleware
from .api.routes import analysis, health, model
from .core.config import Settings, get_settings
from .core.constants import API_VERSION, PROJECT_NAME
from .core.lifespan import AppContainer, app_lifespan
from .core.logging import configure_logging


def create_app(
    settings: Settings | None = None,
    *,
    container: AppContainer | None = None,
) -> FastAPI:
    """Build and configure the RetinaCog FastAPI application."""
    cfg = settings or get_settings()
    configure_logging(cfg.log_level)

    app = FastAPI(
        title=f"{PROJECT_NAME} API",
        version=API_VERSION,
        description=(
            "Experimental academic API for retinal fundus image classification using frozen "
            "EfficientNet-B0, temperature scaling, normalized entropy, Human-in-the-Loop review "
            "policy, and Grad-CAM explainability. Not clinically validated."
        ),
        lifespan=app_lifespan,
    )
    app.state.settings = cfg
    if container is not None:
        app.state.container = container

    register_exception_handlers(app)

    # Innermost first: MaxRequestSize -> RequestContext -> CORS (errors get CORS headers)
    app.add_middleware(
        MaxRequestSizeMiddleware,
        max_body_bytes=cfg.max_upload_bytes + (512 * 1024),
    )
    app.add_middleware(RequestContextMiddleware)

    origins = cfg.parsed_cors_origins
    if origins:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=origins,
            allow_credentials=False,
            allow_methods=["GET", "POST", "OPTIONS"],
            allow_headers=["Content-Type", "Accept", "X-Request-ID"],
            expose_headers=["X-Request-ID", "X-Process-Time-Ms"],
        )

    app.include_router(health.router)
    app.include_router(model.router)
    app.include_router(analysis.router)

    return app
