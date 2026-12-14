"""Deterministic Phase 02 evaluation preprocessing for RetinaCog."""

from __future__ import annotations

from dataclasses import asdict, dataclass

import numpy as np
import torch
from PIL import Image
from torchvision import transforms as T

from ..core.constants import (
    FOV_CROP_MIN_BORDER_FRAC,
    FOV_THRESHOLD,
    IMAGENET_MEAN,
    IMAGENET_STD,
    IMG_SIZE,
)


@dataclass(frozen=True)
class PreprocessInfo:
    """Traceability record for deterministic Phase 02 geometric preprocessing."""

    src_width: int
    src_height: int
    src_mode: str
    fov_bbox: tuple[int, int, int, int]
    border_frac: tuple[float, float, float, float]
    cropped: bool
    crop_box: tuple[int, int, int, int]
    padded_side: int
    pad_px: int
    resize_scale: float
    out_width: int
    out_height: int

    def to_dict(self) -> dict[str, object]:
        data = asdict(self)
        for key, value in list(data.items()):
            if isinstance(value, tuple):
                data[key] = list(value)
        return data


def to_rgb(img: Image.Image) -> Image.Image:
    return img if img.mode == "RGB" else img.convert("RGB")


def fov_bbox(img: Image.Image, threshold: int = FOV_THRESHOLD) -> tuple[int, int, int, int]:
    """Bounding box of the retinal field of view (non-black region)."""
    gray = np.asarray(img.convert("L"))
    mask = gray > threshold
    if not mask.any():
        return (0, 0, img.size[0], img.size[1])
    rows = np.where(mask.any(axis=1))[0]
    cols = np.where(mask.any(axis=0))[0]
    return (int(cols[0]), int(rows[0]), int(cols[-1] + 1), int(rows[-1] + 1))


def border_fractions(
    img: Image.Image, bbox: tuple[int, int, int, int]
) -> tuple[float, float, float, float]:
    w, h = img.size
    left, top, right, bottom = bbox
    return (left / w, top / h, (w - right) / w, (h - bottom) / h)


def preprocess_image(
    img: Image.Image,
    size: int = IMG_SIZE,
    crop_min_border: float = FOV_CROP_MIN_BORDER_FRAC,
) -> tuple[Image.Image, PreprocessInfo]:
    """Deterministic Phase 02 RGB -> (optional FOV crop) -> square pad -> LANCZOS resize."""
    rgb = to_rgb(img)
    src_w, src_h = rgb.size
    bbox = fov_bbox(rgb)
    fracs = border_fractions(rgb, bbox)
    do_crop = any(f > crop_min_border for f in fracs)
    crop_box = bbox if do_crop else (0, 0, src_w, src_h)
    work = rgb.crop(crop_box) if do_crop else rgb

    w, h = work.size
    side = max(w, h)
    if (w, h) != (side, side):
        canvas = Image.new("RGB", (side, side), (0, 0, 0))
        canvas.paste(work, ((side - w) // 2, (side - h) // 2))
        work = canvas
    scale = size / side
    out = work.resize((size, size), Image.Resampling.LANCZOS)
    info = PreprocessInfo(
        src_width=src_w,
        src_height=src_h,
        src_mode=img.mode,
        fov_bbox=bbox,
        border_frac=(
            round(fracs[0], 4),
            round(fracs[1], 4),
            round(fracs[2], 4),
            round(fracs[3], 4),
        ),
        cropped=bool(do_crop),
        crop_box=(int(crop_box[0]), int(crop_box[1]), int(crop_box[2]), int(crop_box[3])),
        padded_side=int(side),
        pad_px=int(side - max(w, h)),
        resize_scale=round(scale, 6),
        out_width=size,
        out_height=size,
    )
    return out, info


def eval_transforms() -> T.Compose:
    """Deterministic Phase 02 evaluation transform (no augmentation, no CLAHE)."""
    return T.Compose([T.ToTensor(), T.Normalize(IMAGENET_MEAN, IMAGENET_STD)])


def preprocess_pil_to_tensor(
    image: Image.Image,
    transform: T.Compose | None = None,
    size: int = IMG_SIZE,
) -> tuple[torch.Tensor, PreprocessInfo | None]:
    """Convert an input PIL image into a float32 [1, 3, 224, 224] tensor matching Phase 02/05."""
    rgb = to_rgb(image)
    info: PreprocessInfo | None = None
    if rgb.size != (size, size):
        rgb, info = preprocess_image(rgb, size=size)
        rgb = to_rgb(rgb)
    tf = transform or eval_transforms()
    tensor = tf(rgb).unsqueeze(0).to(dtype=torch.float32)
    return tensor, info
