"""Download and verify best_model.pth from the GitHub Release (stdlib only).

Runs with a bare Python 3.12+ before any project dependencies are installed:

    python apps/api/scripts/download_model.py

The checkpoint is streamed to a temporary file next to the target, checked
against the exact expected byte size and SHA-256, and only then atomically
renamed into place. The checkpoint is never loaded before verification, the
temporary file is removed on any failure, and no partial file is left behind.

Environment overrides:
    RETINACOG_MODEL_URL         download URL (default: v1.0.0-demo release asset)
    RETINACOG_MODEL_PATH        target path (default: apps/api/model/best_model.pth)
    RETINACOG_MODEL_SHA256      expected SHA-256 hex digest
    RETINACOG_MODEL_SIZE_BYTES  expected exact size in bytes
"""

from __future__ import annotations

import hashlib
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

DEFAULT_MODEL_URL = (
    "https://github.com/aiengmohamedtayal-netizen/retinacog"
    "/releases/download/v1.0.0-demo/best_model.pth"
)
DEFAULT_SHA256 = "fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a"
DEFAULT_SIZE_BYTES = 41_720_277
TIMEOUT_SEC = 60
CHUNK_BYTES = 1024 * 1024


def default_target_path() -> Path:
    # apps/api/scripts/download_model.py -> apps/api/model/best_model.pth
    return Path(__file__).resolve().parent.parent / "model" / "best_model.pth"


def sha256_of(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(CHUNK_BYTES), b""):
            digest.update(chunk)
    return digest.hexdigest()


def verify(path: Path, expected_sha256: str, expected_size: int) -> None:
    size = path.stat().st_size
    if size != expected_size:
        raise ValueError(
            f"size mismatch for {path.name}: got {size} bytes, "
            f"expected {expected_size} bytes"
        )
    actual = sha256_of(path)
    if actual != expected_sha256.lower():
        raise ValueError(
            f"SHA-256 mismatch for {path.name}: got {actual}, "
            f"expected {expected_sha256.lower()}"
        )


def download(url: str, target: Path, expected_sha256: str, expected_size: int) -> Path:
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.exists():
        try:
            verify(target, expected_sha256, expected_size)
        except ValueError:
            pass  # stale/corrupt local copy: replace it below
        else:
            print(f"Model already present and verified: {target}")
            return target

    tmp_path = target.with_suffix(target.suffix + ".part")
    request = urllib.request.Request(
        url, headers={"User-Agent": "retinacog-download-model"}
    )
    try:
        print(f"Downloading {url}\n        -> {target}")
        with urllib.request.urlopen(request, timeout=TIMEOUT_SEC) as response, \
                tmp_path.open("wb") as out:
            while True:
                chunk = response.read(CHUNK_BYTES)
                if not chunk:
                    break
                out.write(chunk)
        verify(tmp_path, expected_sha256, expected_size)
    except (OSError, ValueError, urllib.error.URLError) as exc:
        tmp_path.unlink(missing_ok=True)
        raise SystemExit(
            f"ERROR: model download failed: {exc}\n"
            "No file was installed. Check your connection, or download "
            "best_model.pth manually from the Releases page and place it at "
            f"{target}, then run verify_model.py."
        ) from exc

    os.replace(tmp_path, target)  # atomic rename on the same filesystem
    print(
        f"Verified model artifact ready at {target} "
        f"({expected_size} bytes, sha256={expected_sha256.lower()})"
    )
    return target


def main() -> int:
    url = os.environ.get("RETINACOG_MODEL_URL", DEFAULT_MODEL_URL)
    target = Path(os.environ.get("RETINACOG_MODEL_PATH", default_target_path()))
    if not target.is_absolute():
        target = (Path.cwd() / target).resolve()
    expected_sha256 = os.environ.get("RETINACOG_MODEL_SHA256", DEFAULT_SHA256)
    try:
        expected_size = int(
            os.environ.get("RETINACOG_MODEL_SIZE_BYTES", DEFAULT_SIZE_BYTES)
        )
    except ValueError:
        print("ERROR: RETINACOG_MODEL_SIZE_BYTES must be an integer.", file=sys.stderr)
        return 1
    download(url, target, expected_sha256, expected_size)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
