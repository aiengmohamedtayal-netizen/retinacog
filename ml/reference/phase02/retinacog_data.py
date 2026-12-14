"""RetinaCog Phase 02 — data utilities.

Single source of truth for paths, constants, image decoding and the deterministic
preprocessing pipeline. Imported by the notebooks, the tests and Phase 03.

Design rules:
  * the original dataset is never modified; every function here is read-only on sources
  * the preprocessing pipeline is deterministic: same input bytes -> same output bytes
  * no image is ever written as a normalised tensor; normalisation lives in the torch transforms
"""
from __future__ import annotations

import hashlib
import io
import json
import os
from dataclasses import dataclass, asdict

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None

CLASS_NAMES = ['No_DR', 'Mild', 'Moderate', 'Severe', 'Proliferate_DR']
CLASS_TO_IDX = {n: i for i, n in enumerate(CLASS_NAMES)}
N_CLASSES = 5

IMG_SIZE = 224
IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)
SEED = 42

# a pixel is "retina" if its grey level is above this; the fundus circle is bright on black
FOV_THRESHOLD = 7
# crop the black border only when it occupies more than this fraction of a side
FOV_CROP_MIN_BORDER_FRAC = 0.04


# --------------------------------------------------------------------------- paths
def _retinacog_paths():
    """The single path scheme (retinacog_paths.py), imported lazily."""
    try:
        import retinacog_paths
        return retinacog_paths
    except ImportError:
        from pathlib import Path as _Path
        for _parent in _Path(__file__).resolve().parents:
            if (_parent / 'retinacog_paths.py').is_file():
                sys.path.insert(0, str(_parent))
                import retinacog_paths
                return retinacog_paths
        raise


def drive_root() -> str:
    """Folder that contains the phase folders, resolved by retinacog_paths (RETINACOG_ROOT)."""
    return str(_retinacog_paths().root())


def project_dir() -> str:
    return str(_retinacog_paths().root())


def out_dir() -> str:
    return os.path.join(project_dir(), '06_preprocessing')


def ensure_dirs(*paths: str) -> None:
    for p in paths:
        os.makedirs(p, exist_ok=True)


# --------------------------------------------------------------------------- hashing
def sha256_bytes(blob: bytes) -> str:
    return hashlib.sha256(blob).hexdigest()


def sha256_file(path: str, chunk: int = 1 << 20) -> str:
    h = hashlib.sha256()
    with open(path, 'rb') as fh:
        for block in iter(lambda: fh.read(chunk), b''):
            h.update(block)
    return h.hexdigest()


# --------------------------------------------------------------------------- images
def decode(blob: bytes) -> Image.Image:
    """Decode and validate. Raises on an unreadable image; never returns a partial image."""
    img = Image.open(io.BytesIO(blob))
    img.load()
    return img


def to_rgb(img: Image.Image) -> Image.Image:
    return img if img.mode == 'RGB' else img.convert('RGB')


@dataclass
class PreprocessInfo:
    """Everything needed to trace one processed image back to its source."""
    src_width: int
    src_height: int
    src_mode: str
    fov_bbox: tuple
    border_frac: tuple
    cropped: bool
    crop_box: tuple
    padded_side: int
    pad_px: int
    resize_scale: float
    out_width: int
    out_height: int


def fov_bbox(img: Image.Image, threshold: int = FOV_THRESHOLD) -> tuple:
    """Bounding box of the retinal field of view (non-black region)."""
    gray = np.asarray(img.convert('L'))
    mask = gray > threshold
    if not mask.any():
        return (0, 0, img.size[0], img.size[1])
    rows = np.where(mask.any(axis=1))[0]
    cols = np.where(mask.any(axis=0))[0]
    return (int(cols[0]), int(rows[0]), int(cols[-1] + 1), int(rows[-1] + 1))


def border_fractions(img: Image.Image, bbox: tuple) -> tuple:
    w, h = img.size
    left, top, right, bottom = bbox
    return (left / w, top / h, (w - right) / w, (h - bottom) / h)


def preprocess_image(img: Image.Image, size: int = IMG_SIZE,
                     crop_min_border: float = FOV_CROP_MIN_BORDER_FRAC) -> tuple:
    """Deterministic RGB -> (optional FOV crop) -> square pad -> resize pipeline.

    Order is fixed and documented: decode, RGB, FOV box, crop only when the black border is
    larger than ``crop_min_border`` of a side, pad to square with black, resize to size x size.

    Padding (never cropping to the target aspect) is what protects peripheral retinal lesions.
    """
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
        canvas = Image.new('RGB', (side, side), (0, 0, 0))
        canvas.paste(work, ((side - w) // 2, (side - h) // 2))
        work = canvas
    scale = size / side
    out = work.resize((size, size), Image.LANCZOS)
    info = PreprocessInfo(
        src_width=src_w, src_height=src_h, src_mode=img.mode,
        fov_bbox=bbox, border_frac=tuple(round(f, 4) for f in fracs),
        cropped=bool(do_crop), crop_box=tuple(int(v) for v in crop_box),
        padded_side=int(side), pad_px=int(side - max(w, h)),
        resize_scale=round(scale, 6), out_width=size, out_height=size,
    )
    return out, info


def info_dict(info: PreprocessInfo) -> dict:
    d = asdict(info)
    for k, v in list(d.items()):
        if isinstance(v, tuple):
            d[k] = list(v)
    return d


def preprocess_bytes(blob: bytes, size: int = IMG_SIZE) -> tuple:
    """bytes -> (PIL image, info dict). Deterministic and byte-reproducible."""
    img = decode(blob)
    out, info = preprocess_image(img, size=size)
    return out, info_dict(info)


def png_bytes(img: Image.Image) -> bytes:
    buf = io.BytesIO()
    img.save(buf, format='PNG')
    return buf.getvalue()


# --------------------------------------------------------------------------- config
DEFAULT_CONFIG = {
    'image_size': IMG_SIZE,
    'seed': SEED,
    'class_names': CLASS_NAMES,
    'imagenet_mean': list(IMAGENET_MEAN),
    'imagenet_std': list(IMAGENET_STD),
    'batch_size': 32,
    'num_workers': 2,
    'split_fractions': {'train': 0.70, 'validation': 0.15, 'test': 0.15},
    'fov_threshold': FOV_THRESHOLD,
    'fov_crop_min_border_frac': FOV_CROP_MIN_BORDER_FRAC,
    'augmentation': {
        'horizontal_flip_p': 0.5,
        'vertical_flip_p': 0.0,
        'rotation_degrees': 10,
        'brightness': 0.10,
        'contrast': 0.10,
    },
}


def load_config(path: str | None = None) -> dict:
    cfg = json.loads(json.dumps(DEFAULT_CONFIG))
    if path and os.path.exists(path):
        with open(path) as fh:
            cfg.update(json.load(fh))
    return cfg


def save_json(obj, path: str) -> None:
    with open(path, 'w') as fh:
        json.dump(obj, fh, indent=2, default=str)
