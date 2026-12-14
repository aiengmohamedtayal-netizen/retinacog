"""RetinaCog Phase 02 — PyTorch data pipeline.

Datasets read the processed zips directly (Phase 03 should copy them to local disk first).
Transforms are split so that the training set is the only place augmentation can happen:
``eval_transforms`` is deterministic and used by validation, internal test and external test.
"""
from __future__ import annotations

import os
import random
import zipfile

import numpy as np
import torch
from torch.utils.data import Dataset, DataLoader
from PIL import Image

from retinacog_data import IMAGENET_MEAN, IMAGENET_STD, IMG_SIZE, CLASS_NAMES

Image.MAX_IMAGE_PIXELS = None


def set_seed(seed: int = 42) -> None:
    """Seed everything that can influence a run."""
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    torch.cuda.manual_seed_all(seed)
    torch.backends.cudnn.deterministic = True
    torch.backends.cudnn.benchmark = False
    os.environ['PYTHONHASHSEED'] = str(seed)


def train_transforms(cfg: dict | None = None):
    """Conservative augmentation for the training split only.

    Rotation is limited to +-10 degrees, vertical flip is off by default (it mirrors anatomy
    that has a consistent orientation), brightness and contrast are mild. Nothing here removes
    or invents retinal features.
    """
    from torchvision import transforms as T
    a = (cfg or {}).get('augmentation', {})
    return T.Compose([
        T.RandomHorizontalFlip(p=a.get('horizontal_flip_p', 0.5)),
        T.RandomVerticalFlip(p=a.get('vertical_flip_p', 0.0)),
        T.RandomRotation(degrees=a.get('rotation_degrees', 10), fill=0),
        T.ColorJitter(brightness=a.get('brightness', 0.10),
                      contrast=a.get('contrast', 0.10)),
        T.ToTensor(),
        T.Normalize(IMAGENET_MEAN, IMAGENET_STD),
    ])


def eval_transforms():
    """Deterministic: no randomness at all, used for validation, test and external test."""
    from torchvision import transforms as T
    return T.Compose([T.ToTensor(), T.Normalize(IMAGENET_MEAN, IMAGENET_STD)])


class ZipFundusDataset(Dataset):
    """224x224 PNGs stored in one zip per split, addressed by ``image_path_in_processed_zip``."""

    def __init__(self, manifest, zip_path: str, transform=None, class_names=None):
        self.records = manifest.reset_index(drop=True)
        self.zip_path = zip_path
        self.transform = transform
        self.class_names = list(class_names or CLASS_NAMES)
        self._pid = None
        self._zf = None

    def _zip(self) -> zipfile.ZipFile:
        if self._pid != os.getpid() or self._zf is None:
            self._zf = zipfile.ZipFile(self.zip_path)
            self._pid = os.getpid()
        return self._zf

    def __len__(self) -> int:
        return len(self.records)

    def __getitem__(self, idx):
        row = self.records.iloc[idx]
        img = Image.open(io_bytes(self._zip().read(row['image_path_in_processed_zip']))).convert('RGB')
        if self.transform is not None:
            img = self.transform(img)
        return img, int(row['label'])

    def __getstate__(self):
        state = self.__dict__.copy()
        state['_zf'] = None
        state['_pid'] = None
        return state


def io_bytes(blob: bytes):
    import io
    return io.BytesIO(blob)


def make_loader(dataset, batch_size: int = 32, shuffle: bool = False,
                num_workers: int = 2, seed: int = 42, drop_last: bool = False):
    """DataLoader factory with a seeded generator so shuffling is reproducible."""
    g = torch.Generator()
    g.manual_seed(seed)
    return DataLoader(dataset, batch_size=batch_size, shuffle=shuffle, num_workers=num_workers,
                      drop_last=drop_last, generator=g, pin_memory=torch.cuda.is_available())


def describe_batch(images: torch.Tensor, labels: torch.Tensor) -> dict:
    """Facts about one batch, used by the tests and the verification report."""
    return {
        'image_shape': list(images.shape),
        'image_dtype': str(images.dtype),
        'label_shape': list(labels.shape),
        'label_dtype': str(labels.dtype),
        'label_min': int(labels.min()),
        'label_max': int(labels.max()),
        'images_finite': bool(torch.isfinite(images).all()),
        'per_channel_mean': [round(float(images[:, c].mean()), 4) for c in range(images.shape[1])],
        'per_channel_std': [round(float(images[:, c].std()), 4) for c in range(images.shape[1])],
    }
