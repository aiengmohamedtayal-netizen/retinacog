"""FastAPI dependency providers."""

from __future__ import annotations

from fastapi import Request

from ..core.constants import ERROR_MODEL_NOT_READY
from ..core.lifespan import AppContainer
from ..services.analysis_service import AnalysisService, ServiceDomainError
from ..services.model_service import ModelService


def get_optional_container(request: Request) -> AppContainer | None:
    return getattr(request.app.state, "container", None)


def get_container(request: Request) -> AppContainer:
    container = get_optional_container(request)
    if container is None:
        raise ServiceDomainError(
            code=ERROR_MODEL_NOT_READY,
            message="النموذج المرجعي غير جاهز للاستدلال حاليًا. يُرجى المحاولة بعد قليل.",
            status_code=503,
        )
    return container


def get_model_service(request: Request) -> ModelService:
    return get_container(request).model_service


def get_analysis_service(request: Request) -> AnalysisService:
    return get_container(request).analysis_service
