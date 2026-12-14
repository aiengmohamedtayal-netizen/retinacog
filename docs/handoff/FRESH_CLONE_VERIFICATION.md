# Fresh Clone Verification

Status: **PASS** — verified 2026-12-14 on Linux from a fresh clone of `main`
(merge commit `fab6539f2ce7dc9c9e9a7a62977da173173a52de`, 225 tracked files).

## Procedure

1. Fresh clone of `main` into a new empty folder (previous workspace not reused).
2. Installed dependencies from scratch: frontend `pnpm install`, backend `uv sync`
   in `apps/api` (use Python 3.12 — see `.python-version`; newer interpreters
   can fail building Pillow).
3. Copied `.env.example` to `.env` (root, `apps/api`, `apps/web`) and set the
   frontend to HTTP mode (`VITE_ANALYSIS_MODE=http`).
4. Placed `best_model.pth` at `apps/api/model/best_model.pth` (manual copy from
   the project Drive; the model is never committed to git) and verified:
   - Size: 41,720,277 bytes
   - SHA-256: `fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a`
   - `apps/api/scripts/verify_model.py`: OK (efficientnet_b0,
     stage=stage_b_fine_tuning, epoch=19, classes=5, hash_verified_archive).

## Results

- `GET /health` → 200, status ok, version 0.6.0.
- `GET /ready` → 200, ready=true; modelLoaded, hashVerified,
  classMappingLoaded, preprocessingReady, calibrationReady and
  gradcamLayerVerified all true.
- `GET /api/v1/model` → 200; checkpoint hash matches; temperature 0.9135,
  confidence threshold 0.40, entropy threshold 0.45, Grad-CAM target
  `features[-1]`.
- `POST /api/v1/analyze` → 200 with prediction, five raw and calibrated
  probabilities, confidence, normalized entropy, review status and Grad-CAM
  heatmap/overlay.
- Frontend in HTTP mode against the real backend: uploading a permitted
  synthetic test image through the UI showed the prediction, the five
  probabilities, confidence, normalized entropy, review status and the
  Grad-CAM overlay (original/heatmap/comparison tabs).
- Tracked-files scan: no `best_model.pth`, no `*.pth`/`*.pt`, no `.env`, and
  no dataset tracked in git; working tree clean with model and `.env` present
  locally (gitignored).

## Caveats

- The test image was synthetic; the result is a pipeline check, not a
  clinical finding.
- Verified on Linux. Windows/macOS setup is documented in
  `docs/handoff/LOCAL_SETUP.md` but was not executed in this run.
- Docker Compose was not executed in the verification environment (no Docker
  available); CI builds both images (`docker-build` job).
- Manual model copy is the verified path; the Drive download script is
  untested.
