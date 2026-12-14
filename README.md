# RetinaCog

Experimental academic web app for AI315 — Computational Cognitive Science. It analyzes retinal fundus
images and estimates one of five diabetic-retinopathy severity classes using an EfficientNet-B0 model,
with calibrated probabilities, uncertainty, a human-review policy and Grad-CAM explanations.

> **Disclaimer:** research/teaching prototype. **Not a medical device; not for diagnosis or clinical decisions.**
> External validation (IDRiD, ≈45% accuracy) shows strong domain shift. See [docs/DISCLAIMER.md](docs/DISCLAIMER.md).

## Features
- Arabic-first RTL UI (dark/light), React + TypeScript + Vite + Tailwind (`apps/web`).
- FastAPI backend serving the frozen model (`apps/api`): `/health`, `/ready`, `/api/v1/model`, `/api/v1/analyze`.
- Five-class probabilities, confidence, normalized entropy, review flag, Grad-CAM overlay.
- Offline mock mode for UI development; clearly labeled as demo data.

## Architecture
```
Browser (React, :5173) ── HTTP multipart ──► FastAPI (:8000) ──► CognitiveEngine
                                                       EfficientNet-B0 → temperature scaling (0.9135)
                                                       → confidence/entropy → review policy → Grad-CAM
```
Details: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), [API contract](docs/api/analysis-contract.md), [OpenAPI](docs/api/openapi.json).

## Prerequisites
| Tool | Version |
| --- | --- |
| Node.js | ≥ 20 (tested 22) |
| pnpm | ≥ 9 (`corepack enable`) |
| Python | 3.12 |
| uv | latest (`pip install uv`) |
| Docker (optional) | 24+ |

Platforms: **tested on Linux (Ubuntu 24.04) only.** macOS and Windows commands are provided but untested.

## Quick Start

```bash
git clone https://github.com/aiengmohamedtayal-netizen/retinacog.git
cd retinacog

# 1. install
pnpm install
(cd apps/api && uv sync)

# 2. environment files
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
#   edit apps/web/.env -> VITE_ANALYSIS_MODE=http   (default "mock" = demo data only)

# 3. download the model from the GitHub Release (not in Git history)
python apps/api/scripts/download_model.py
# 4. verify it
(cd apps/api && uv run python scripts/verify_model.py)

# 5. run backend + frontend together
pnpm dev
# or separately:
pnpm dev:api     # http://localhost:8000  (docs at /docs)
pnpm dev:web     # http://localhost:5173
```
Open http://localhost:5173, upload a fundus image, press analyze.

<details><summary>Windows PowerShell</summary>

```powershell
git clone https://github.com/aiengmohamedtayal-netizen/retinacog.git
cd retinacog
pnpm install
cd apps/api; uv sync; cd ../..
Copy-Item apps/api/.env.example apps/api/.env
Copy-Item apps/web/.env.example apps/web/.env
# place best_model.pth in apps\api\model\
cd apps/api; uv run python scripts/verify_model.py; cd ../..
pnpm dev
```
</details>

## Model
The checkpoint (`best_model.pth`, 41,720,277 bytes, SHA-256
`fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a`) is **not in Git history**.
It is published as an asset of the
[v1.0.0-demo GitHub Release](https://github.com/aiengmohamedtayal-netizen/retinacog/releases/tag/v1.0.0-demo).

1. Scripted download + verification (standard-library Python only):
   `python apps/api/scripts/download_model.py`
   (streams to a temp file → exact size + SHA-256 check → atomic rename to
   `apps/api/model/best_model.pth`).
2. Verify the installed checkpoint:
   `cd apps/api && uv run python scripts/verify_model.py`.
3. Manual fallback (always works): download
   [best_model.pth](https://github.com/aiengmohamedtayal-netizen/retinacog/releases/download/v1.0.0-demo/best_model.pth)
   from the Releases page, place it at `apps/api/model/best_model.pth`, then run
   `verify_model.py` as above.

Windows users can instead download the ready-made
[RetinaCog_Windows_Local_Demo.zip](https://github.com/aiengmohamedtayal-netizen/retinacog/releases/download/v1.0.0-demo/RetinaCog_Windows_Local_Demo.zip)
from the same release (code + model + setup/start scripts).

Academic experimental use only; **not clinically validated** — external IDRiD accuracy
is 0.4535 (strong domain shift). Full guide: [models/MODEL_RETRIEVAL.md](models/MODEL_RETRIEVAL.md)
and [docs/handoff/MODEL_SETUP.md](docs/handoff/MODEL_SETUP.md).

## Docker
```bash
cp apps/api/.env.example apps/api/.env          # optional
# place the model at apps/api/model/best_model.pth (mounted read-only, never baked in)
docker compose up --build
# web  -> http://localhost:5173   api -> http://localhost:8000
```

## Testing
```bash
pnpm verify          # repo checks + typecheck + lint + unit tests (web+api) + build
pnpm test:e2e        # needs: pnpm --filter @retinacog/web exec playwright install chromium
cd apps/api && uv run pytest -m real_model   # real checkpoint tests (skipped if model absent)
python3 scripts/verify_repository.py --history
```
Guide: [docs/TESTING.md](docs/TESTING.md).

## Repository layout
`apps/web` UI · `apps/api` FastAPI · `ml/` lightweight ML configs + Phase 02 reference · `models/` model metadata/checksum
(no weights) · `data/` (git-ignored datasets) · `reports/` · `notebooks/` · `docs/` · `scripts/` · `.github/`.

## Troubleshooting
See [docs/handoff/TROUBLESHOOTING.md](docs/handoff/TROUBLESHOOTING.md). Common: `/ready` 503 → model missing/hash mismatch;
CORS error → add your origin to `RETINACOG_CORS_ORIGINS`; UI shows "demo" → set `VITE_ANALYSIS_MODE=http` and restart Vite.

## Limitations
See [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md). Notably: internal test 0.7678 (400/521); external IDRiD ≈0.4535.

## Disclaimer
Academic and non-clinical. Outputs must never be used for medical decisions.

## Documentation
[Local setup](docs/handoff/LOCAL_SETUP.md) · [Fresh-clone verification](docs/handoff/FRESH_CLONE_VERIFICATION.md) ·
[Integration](docs/handoff/BACKEND_FRONTEND_INTEGRATION.md) · [Delivery report](docs/handoff/REPOSITORY_DELIVERY_REPORT.md) ·
[Model card](MODEL_CARD.md) · [Data card](DATA_CARD.md) · [Security](SECURITY.md) · [Privacy](PRIVACY.md) ·
[Contributing](CONTRIBUTING.md) · [Changelog](CHANGELOG.md) · [Citation](CITATION.cff)

## License
MIT for source code ([LICENSE](LICENSE)). Model weights and datasets are governed by their own terms.
