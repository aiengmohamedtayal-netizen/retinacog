"""Safe image decoding, EXIF stripping, orientation normalization, and PNG data URI encoding."""

from __future__ import annotations

import base64
import io

from PIL import Image, ImageOps


def prepare_display_image(image: Image.Image, max_side: int = 640) -> Image.Image:
    """Normalize orientation, convert to clean RGB without EXIF metadata, and cap size."""
    oriented = ImageOps.exif_transpose(image)
    rgb = oriented.convert("RGB")
    # Create a fresh Image buffer from pixel data so no EXIF/comment chunks survive
    clean = Image.new("RGB", rgb.size)
    clean.putdata(list(rgb.getdata()))
    width, height = clean.size
    longest = max(width, height)
    if longest > max_side:
        scale = max_side / float(longest)
        new_size = (max(1, int(round(width * scale))), max(1, int(round(height * scale))))
        clean = clean.resize(new_size, Image.Resampling.LANCZOS)
    return clean


def image_to_png_bytes(image: Image.Image) -> bytes:
    """Serialize a PIL image as metadata-free RGB PNG bytes."""
    buf = io.BytesIO()
    rgb = image.convert("RGB")
    rgb.save(buf, format="PNG", optimize=True)
    return buf.getvalue()


def image_to_png_data_uri(image: Image.Image) -> str:
    """Encode a PIL image as an in-memory PNG data URI (zero persistent disk writes)."""
    encoded = base64.b64encode(image_to_png_bytes(image)).decode("ascii")
    return f"data:image/png;base64,{encoded}"
