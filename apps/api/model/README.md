# Model Checkpoint Directory (`apps/api/model/`)

`best_model.pth` is **never** committed to ordinary Git history.

## Verified Artifact Specification

- **Filename**: `best_model.pth`
- **Architecture**: `EfficientNet-B0` (`Stage B`, epoch `19`)
- **Size**: `41,720,277` bytes
- **SHA-256**: `fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a`

## Retrieval Options

1. **Automated download with hash & size verification**:
   ```bash
   RETINACOG_MODEL_URL="https://..." uv run python scripts/download_model.py
   ```
2. **Manual local placement**:
   Copy the verified `best_model.pth` into `apps/api/model/best_model.pth` (or point `RETINACOG_MODEL_PATH` to it) and run:
   ```bash
   uv run python scripts/verify_model.py
   ```
3. **Future GitHub Release Asset**:
   Publish `best_model.pth` alongside `MODEL_CHECKSUM.sha256` on a GitHub Release, then set `RETINACOG_MODEL_URL` to the release asset URL. `scripts/download_model.py` streams to a temporary file, enforces size (`41,720,277` bytes) and SHA-256 before atomic rename, and never executes unverified artifacts.
