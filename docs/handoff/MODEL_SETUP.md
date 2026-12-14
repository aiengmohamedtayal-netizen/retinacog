# Model Setup

- File: `best_model.pth` — 41,720,277 bytes — SHA-256 `fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a`
- Source (manual download): https://drive.google.com/file/d/1ktKGEJW9Ixr8sac28XXm9TT5XdunZwxf/view
- Destination: `apps/api/model/best_model.pth` (git-ignored)

## Manual placement (mandatory fallback)
1. Download from Drive in a browser. 2. Move to `apps/api/model/best_model.pth`.
3. `cd apps/api && uv run python scripts/verify_model.py` → prints `OK: EfficientNet-B0 ...`.
Checksum without Python: `sha256sum apps/api/model/best_model.pth` (Linux/macOS) or
`Get-FileHash apps\api\model\best_model.pth -Algorithm SHA256` (PowerShell) and compare with `models/MODEL_CHECKSUM.sha256`.

## Scripted download (direct URL only)
`RETINACOG_MODEL_URL=<direct https url> uv run python scripts/download_model.py` — streams to a temp file,
checks size + SHA-256, then atomic rename. Drive "view" URLs are not direct URLs; this path was **not** tested against Drive.

## Custom location
Set `RETINACOG_MODEL_PATH` (relative paths resolve against `apps/api`).
