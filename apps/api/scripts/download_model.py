"""Retrieve and verify best_model.pth safely before model loading.

Supports reusing a valid local file or streaming from RETINACOG_MODEL_URL
to a temporary file, checking exact byte size and SHA-256 before atomic rename.
Never logs signed URLs or credentials.
"""

from __future__ import annotations

import sys

from retinacog_api.core.config import get_settings
from retinacog_api.core.logging import configure_logging
from retinacog_api.services.artifact_service import (
    ArtifactVerificationError,
    download_model_artifact,
)


def main() -> int:
    settings = get_settings()
    configure_logging(settings.log_level)
    try:
        verified = download_model_artifact(
            target_path=settings.model_path,
            download_url=settings.model_url,
            expected_sha256=settings.model_sha256,
            expected_size_bytes=settings.model_size_bytes,
            timeout_sec=settings.model_download_timeout_sec,
        )
    except ArtifactVerificationError as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1

    print(
        f"Verified model artifact ready at {verified.path.name} "
        f"({verified.size_bytes} bytes, sha256={verified.sha256})"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
