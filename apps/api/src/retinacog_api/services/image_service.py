"""Secure streaming image upload validation, decoding, and EXIF stripping."""

from __future__ import annotations

import io
from dataclasses import dataclass
from pathlib import Path

from fastapi import UploadFile
from PIL import Image, UnidentifiedImageError

from ..core.constants import (
    ERROR_EMPTY_FILE,
    ERROR_FILE_TOO_LARGE,
    ERROR_INVALID_IMAGE,
    ERROR_UNSUPPORTED_MEDIA_TYPE,
)
from ..core.security import (
    ALLOWED_EXTENSIONS,
    ALLOWED_MIME_TYPES,
    EXTENSION_TO_PIL_FORMATS,
    MAX_IMAGE_PIXELS,
    MIME_TO_PIL_FORMATS,
    MIN_IMAGE_DIMENSION,
)
from ..utils.images import prepare_display_image


class ImageUploadError(RuntimeError):
    """Structured domain error raised during upload validation or image decoding."""

    def __init__(self, code: str, message: str, status_code: int) -> None:
        super().__init__(message)
        self.code = code
        self.message = message
        self.status_code = status_code


@dataclass(frozen=True)
class ValidatedImageInput:
    """In-memory clean RGB image objects ready for inference and display."""

    rgb_image: Image.Image
    display_image: Image.Image
    detected_format: str
    original_size: tuple[int, int]


class ImageService:
    """Validates and decodes uploaded images safely in memory without persistent writes."""

    def __init__(self, *, max_upload_bytes: int, display_max_side: int = 640) -> None:
        self.max_upload_bytes = int(max_upload_bytes)
        self.display_max_side = int(display_max_side)

    async def validate_and_decode(self, upload: UploadFile) -> ValidatedImageInput:
        """Decode uploaded image safely in memory with MIME/magic-byte checks."""
        try:
            content_type = (upload.content_type or "").split(";")[0].strip().lower()
            if content_type not in ALLOWED_MIME_TYPES:
                raise ImageUploadError(
                    code=ERROR_UNSUPPORTED_MEDIA_TYPE,
                    message="نوع الملف غير مدعوم. يُرجى رفع صورة بصيغة JPG أو JPEG أو PNG فقط.",
                    status_code=415,
                )

            raw_name = Path(upload.filename or "").name
            suffix = Path(raw_name).suffix.lower() if raw_name else ""
            if suffix and suffix not in ALLOWED_EXTENSIONS:
                raise ImageUploadError(
                    code=ERROR_UNSUPPORTED_MEDIA_TYPE,
                    message="امتداد الملف غير مدعوم. الامتدادات المسموحة هي .jpg و.jpeg و.png فقط.",
                    status_code=415,
                )

            chunks: list[bytes] = []
            total_bytes = 0
            chunk_size = 256 * 1024
            while True:
                chunk = await upload.read(chunk_size)
                if not chunk:
                    break
                total_bytes += len(chunk)
                if total_bytes > self.max_upload_bytes:
                    raise ImageUploadError(
                        code=ERROR_FILE_TOO_LARGE,
                        message="حجم الصورة يتجاوز الحد الأقصى المسموح به في الخادم.",
                        status_code=413,
                    )
                chunks.append(chunk)

            if total_bytes == 0:
                raise ImageUploadError(
                    code=ERROR_EMPTY_FILE,
                    message="الملف المرفوع فارغ. يُرجى اختيار صورة صالحة.",
                    status_code=400,
                )

            blob = b"".join(chunks)
            return self.decode_verified_bytes(
                blob=blob,
                content_type=content_type,
                suffix=suffix,
            )
        finally:
            await upload.close()

    def decode_verified_bytes(
        self,
        *,
        blob: bytes,
        content_type: str,
        suffix: str = "",
    ) -> ValidatedImageInput:
        """Decode image bytes with decompression-bomb protection and format consistency checks."""
        previous_max_pixels = Image.MAX_IMAGE_PIXELS
        Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS
        try:
            with Image.open(io.BytesIO(blob)) as handle:
                detected_format = (handle.format or "").upper()
                handle.verify()

            if detected_format not in {"JPEG", "PNG"}:
                raise ImageUploadError(
                    code=ERROR_UNSUPPORTED_MEDIA_TYPE,
                    message="محتوى الملف الفعلي ليس صورة JPEG أو PNG صالحة.",
                    status_code=415,
                )

            expected_mime_formats = MIME_TO_PIL_FORMATS.get(content_type, frozenset())
            if detected_format not in expected_mime_formats:
                raise ImageUploadError(
                    code=ERROR_INVALID_IMAGE,
                    message="نوع الملف المعلن لا يطابق المحتوى الفعلي للصورة.",
                    status_code=400,
                )

            if suffix:
                expected_ext_formats = EXTENSION_TO_PIL_FORMATS.get(suffix, frozenset())
                if detected_format not in expected_ext_formats:
                    raise ImageUploadError(
                        code=ERROR_INVALID_IMAGE,
                        message="امتداد الملف لا يطابق التنسيق الفعلي للصورة.",
                        status_code=400,
                    )

            with Image.open(io.BytesIO(blob)) as decoded:
                decoded.load()
                width, height = decoded.size
                if width < MIN_IMAGE_DIMENSION or height < MIN_IMAGE_DIMENSION:
                    raise ImageUploadError(
                        code=ERROR_INVALID_IMAGE,
                        message="أبعاد الصورة صغيرة جدًا ولا تصلح للتحليل.",
                        status_code=400,
                    )
                display_img = prepare_display_image(decoded, max_side=self.display_max_side)
                rgb_img = (
                    display_img.copy()
                    if decoded.size == display_img.size
                    else decoded.convert("RGB")
                )

            return ValidatedImageInput(
                rgb_image=rgb_img,
                display_image=display_img,
                detected_format=detected_format,
                original_size=(int(width), int(height)),
            )
        except ImageUploadError:
            raise
        except Image.DecompressionBombError as exc:
            raise ImageUploadError(
                code=ERROR_INVALID_IMAGE,
                message="أبعاد الصورة تتجاوز الحد الآمن للمعالجة في الذاكرة.",
                status_code=400,
            ) from exc
        except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
            raise ImageUploadError(
                code=ERROR_INVALID_IMAGE,
                message="تعذّر قراءة الصورة أو أنها تالفة. يُرجى اختيار صورة صالحة.",
                status_code=400,
            ) from exc
        finally:
            Image.MAX_IMAGE_PIXELS = previous_max_pixels
