"""Verify local best_model.pth hash, byte size, metadata, and frozen EfficientNet-B0 load."""

from __future__ import annotations

import sys

from retinacog_api.core.config import get_settings
from retinacog_api.ml.inference import resolve_device
from retinacog_api.ml.model import CheckpointValidationError, load_verified_checkpoint
from retinacog_api.services.artifact_service import ArtifactVerificationError, verify_local_model


def main() -> int:
    settings = get_settings()
    try:
        verified = verify_local_model(
            settings.model_path,
            expected_sha256=settings.model_sha256,
            expected_size_bytes=settings.model_size_bytes,
        )
        device = resolve_device(settings.device)
        bundle = load_verified_checkpoint(
            verified.path,
            expected_sha256=settings.model_sha256,
            expected_size_bytes=settings.model_size_bytes,
            device=device,
        )
    except (ArtifactVerificationError, CheckpointValidationError, RuntimeError) as exc:
        print(f"VERIFICATION FAILED: {exc}", file=sys.stderr)
        return 1

    print(
        f"OK: {bundle.architecture} stage={bundle.stage} epoch={bundle.epoch} "
        f"classes={len(bundle.class_names)} sha256={bundle.checkpoint_hash} "
        f"load_mode={bundle.load_mode} device={device}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
