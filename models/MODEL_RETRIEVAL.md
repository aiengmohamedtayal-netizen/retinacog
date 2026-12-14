# Model Retrieval

`best_model.pth` is **not** stored in Git history. It is published as an asset
of the GitHub Release **v1.0.0-demo** and must end up at
`apps/api/model/best_model.pth`.

- Release page: <https://github.com/aiengmohamedtayal-netizen/retinacog/releases/tag/v1.0.0-demo>
- Direct download: <https://github.com/aiengmohamedtayal-netizen/retinacog/releases/download/v1.0.0-demo/best_model.pth>
- Expected size: **41,720,277 bytes**
- Expected SHA-256: `fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a`

## Option A — scripted download (recommended)

From the repository root, with any Python 3.12+ (standard library only, no
project dependencies needed):

```bash
python apps/api/scripts/download_model.py
```

The script streams the asset to a temporary file, verifies the exact byte
size and SHA-256, then atomically renames it to
`apps/api/model/best_model.pth`. On any failure the temporary file is deleted
and nothing is installed.

Overrides (environment variables): `RETINACOG_MODEL_URL`,
`RETINACOG_MODEL_PATH`, `RETINACOG_MODEL_SHA256`,
`RETINACOG_MODEL_SIZE_BYTES`.

## Option B — manual placement (fallback, always works)

1. Download `best_model.pth` from the
   [Releases page](https://github.com/aiengmohamedtayal-netizen/retinacog/releases/tag/v1.0.0-demo).
2. Place it at `apps/api/model/best_model.pth`.
3. Verify it (below).

## Verify

```bash
cd apps/api && uv run python scripts/verify_model.py
```

Expected: `OK: efficientnet_b0 stage=stage_b_fine_tuning epoch=19 classes=5 ...`

## Notes

- Academic experimental use only; **not clinically validated**. External
  IDRiD accuracy is 0.4535 (strong domain shift) — see `MODEL_CARD.md`.
- Never commit the checkpoint: `*.pth` and `apps/api/model/*` are git-ignored
  (except `.gitkeep` and `README.md`).
