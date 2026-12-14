"""Request ID, timing, security headers, size cap, and structured access logging middleware."""

from __future__ import annotations

import uuid
from time import perf_counter

from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.requests import Request
from starlette.responses import Response

from ..core.constants import ERROR_FILE_TOO_LARGE
from ..core.logging import get_logger
from ..core.security import SECURITY_HEADERS
from ..utils.timing import elapsed_ms
from .errors import build_error_response

logger = get_logger("retinacog_api.access")


class RequestContextMiddleware(BaseHTTPMiddleware):
    """Assigns request ID, measures latency, attaches security headers, and logs safely."""

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        incoming_id = request.headers.get("X-Request-ID", "").strip()
        request_id = incoming_id[:64] if incoming_id else uuid.uuid4().hex
        request.state.request_id = request_id

        start = perf_counter()
        response = await call_next(request)
        duration = elapsed_ms(start)

        response.headers["X-Request-ID"] = request_id
        response.headers["X-Process-Time-Ms"] = f"{duration:.2f}"
        for header_name, header_val in SECURITY_HEADERS.items():
            response.headers.setdefault(header_name, header_val)

        container = getattr(request.app.state, "container", None)
        model_ready = bool(
            container is not None and container.model_service.is_ready()
        )
        device = (
            str(container.engine.device)
            if container is not None and container.engine is not None
            else None
        )

        logger.info(
            "HTTP request completed",
            extra={
                "request_id": request_id,
                "method": request.method,
                "endpoint": request.url.path,
                "status_code": response.status_code,
                "duration_ms": duration,
                "model_ready": model_ready,
                "device": device,
            },
        )
        return response


class MaxRequestSizeMiddleware(BaseHTTPMiddleware):
    """Rejects oversized Content-Length uploads early before multipart buffering."""

    def __init__(self, app, *, max_body_bytes: int) -> None:  # type: ignore[no-untyped-def]
        super().__init__(app)
        self.max_body_bytes = int(max_body_bytes)

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        content_length = request.headers.get("content-length")
        if content_length is not None:
            try:
                declared = int(content_length)
            except ValueError:
                declared = 0
            if declared > self.max_body_bytes:
                req_id = getattr(request.state, "request_id", None) or uuid.uuid4().hex
                return build_error_response(
                    status_code=413,
                    code=ERROR_FILE_TOO_LARGE,
                    message="حجم الطلب يتجاوز الحد الأقصى المسموح به في الخادم.",
                    request_id=req_id,
                )
        return await call_next(request)
