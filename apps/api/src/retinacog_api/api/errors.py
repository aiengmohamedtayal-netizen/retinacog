"""Centralized exception handlers ensuring consistent, non-leaking ErrorResponse payloads."""

from __future__ import annotations

import uuid

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from ..core.constants import (
    ERROR_INTERNAL_ERROR,
    ERROR_INVALID_IMAGE,
    ERROR_INVALID_TARGET_CLASS,
    ERROR_SERVICE_UNAVAILABLE,
)
from ..core.logging import get_logger
from ..schemas.errors import ErrorDetail, ErrorResponse
from ..services.analysis_service import ServiceDomainError
from ..services.image_service import ImageUploadError

logger = get_logger("retinacog_api.errors")


def _request_id(request: Request) -> str:
    return getattr(request.state, "request_id", None) or uuid.uuid4().hex


def build_error_response(
    *,
    status_code: int,
    code: str,
    message: str,
    request_id: str,
    details: dict[str, object] | None = None,
) -> JSONResponse:
    payload = ErrorResponse(
        error=ErrorDetail(
            code=code,
            message=message,
            requestId=request_id,
            details=details or {},
        )
    )
    return JSONResponse(status_code=status_code, content=payload.model_dump())


def register_exception_handlers(app: FastAPI) -> None:
    """Attach structured error handlers hiding stack traces, paths, and internals."""

    @app.exception_handler(ImageUploadError)
    async def handle_image_upload_error(request: Request, exc: ImageUploadError) -> JSONResponse:
        req_id = _request_id(request)
        logger.warning(
            "Image upload validation rejected request",
            extra={
                "request_id": req_id,
                "endpoint": request.url.path,
                "status_code": exc.status_code,
                "error_code": exc.code,
            },
        )
        return build_error_response(
            status_code=exc.status_code,
            code=exc.code,
            message=exc.message,
            request_id=req_id,
        )

    @app.exception_handler(ServiceDomainError)
    async def handle_service_domain_error(
        request: Request, exc: ServiceDomainError
    ) -> JSONResponse:
        req_id = _request_id(request)
        logger.warning(
            "Service domain error returned",
            extra={
                "request_id": req_id,
                "endpoint": request.url.path,
                "status_code": exc.status_code,
                "error_code": exc.code,
            },
        )
        return build_error_response(
            status_code=exc.status_code,
            code=exc.code,
            message=exc.message,
            request_id=req_id,
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        req_id = _request_id(request)
        errors = exc.errors()
        loc_parts = [str(part) for err in errors for part in err.get("loc", ())]
        if "gradcam_target_class" in loc_parts:
            code = ERROR_INVALID_TARGET_CLASS
            message = "الفئة المستهدفة لـ Grad-CAM غير صالحة. يجب أن تكون رقمًا من 0 إلى 4."
        else:
            code = ERROR_INVALID_IMAGE
            message = (
                "بيانات الطلب غير مكتملة أو غير صالحة. يُرجى إرفاق ملف صورة صالح في الحقل file."
            )

        logger.warning(
            "Request schema validation failed",
            extra={
                "request_id": req_id,
                "endpoint": request.url.path,
                "status_code": 422,
                "error_code": code,
            },
        )
        return build_error_response(
            status_code=422,
            code=code,
            message=message,
            request_id=req_id,
        )

    @app.exception_handler(HTTPException)
    async def handle_http_exception(request: Request, exc: HTTPException) -> JSONResponse:
        req_id = _request_id(request)
        code = ERROR_SERVICE_UNAVAILABLE if exc.status_code == 503 else ERROR_INTERNAL_ERROR
        message = (
            "الخدمة غير متاحة حاليًا. يُرجى التحقق من جاهزية النموذج والمحاولة لاحقًا."
            if exc.status_code == 503
            else "تعذّر تنفيذ الطلب المطلوب."
        )
        return build_error_response(
            status_code=exc.status_code,
            code=code,
            message=message,
            request_id=req_id,
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_exception(request: Request, exc: Exception) -> JSONResponse:
        req_id = _request_id(request)
        logger.exception(
            "Unhandled server exception (%s)",
            type(exc).__name__,
            extra={
                "request_id": req_id,
                "endpoint": request.url.path,
                "status_code": 500,
                "error_code": ERROR_INTERNAL_ERROR,
            },
        )
        return build_error_response(
            status_code=500,
            code=ERROR_INTERNAL_ERROR,
            message="حدث خطأ داخلي غير متوقع أثناء معالجة الطلب. يُرجى المحاولة لاحقًا.",
            request_id=req_id,
        )
