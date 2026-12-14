# Repository Delivery Report

Status: **PASS** — delivered to `main` on 2026-12-14.

## Delivery

- PR #2 (Phase 06 backend, model serving and HTTP integration) merged into
  `feature/phase-06-frontend` after CI passed (merge commit `770f8c1`).
- One failing frontend unit test (AbortSignal cancellation) was fixed
  test-only, with environment-variable isolation in the test setup
  (commits `dfaa5c6`, `e241d74`); no application logic changed.
- PR #1 (Phase 06 frontend) merged into `main` after CI passed
  (merge commit `fab6539f2ce7dc9c9e9a7a62977da173173a52de`).
  No force push; all branches retained. `main` contains 225 tracked files:
  `apps/web`, `apps/api`, docs, scripts, CI, Docker files and lightweight ML
  metadata (config, registry, checksums) without weights.

## Verification (actually executed)

- Frontend: typecheck, lint (`--max-warnings 0`), 39/39 unit tests (with and
  without a local `.env`), build, 7/7 Playwright E2E (mock mode).
- Backend: ruff clean; pytest 19/19, including 2 real-model tests.
- `scripts/verify_repository.py --history`: 14/14 checks passed (structure,
  forbidden files, secrets, hard-coded paths, full-history scan).
- CI on GitHub: `lightweight-ci` and `docker-build` green.
- Fresh clone verification of `main`: PASS — see
  `docs/handoff/FRESH_CLONE_VERIFICATION.md`.
- Real-model smoke test: `/health`, `/ready`, `/api/v1/model` and
  `/api/v1/analyze` all 200; Grad-CAM heatmap and overlay returned.

## Model

- `best_model.pth` is distributed outside git (project Drive) and placed at
  `apps/api/model/best_model.pth` locally.
- Size 41,720,277 bytes; SHA-256
  `fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a`.
- The model was not modified or retrained. Preprocessing, class mapping,
  temperature 0.9135, confidence threshold 0.40, entropy threshold 0.45 and
  Grad-CAM target `features[-1]` are unchanged.
- No model weights or datasets are tracked in git history.

## Known limitations

- External IDRiD accuracy is about 45% (domain shift), disclosed in
  `/api/v1/model` and the model/data cards.
- Setup verified on Linux; Windows/macOS documented, not executed here.
- Docker Compose not executed in the verification environment; images are
  built in CI.
- LICENSE is MIT (assumption recorded at delivery time).
