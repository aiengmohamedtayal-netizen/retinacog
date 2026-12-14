# models/

Metadata only — **no weights in Git**. `best_model.pth` is published as a
GitHub Release asset and must be placed at `apps/api/model/best_model.pth`.

- Release: <https://github.com/aiengmohamedtayal-netizen/retinacog/releases/tag/v1.0.0-demo>
- Direct download: <https://github.com/aiengmohamedtayal-netizen/retinacog/releases/download/v1.0.0-demo/best_model.pth>
- Scripted download + verification: `python apps/api/scripts/download_model.py`
- Retrieval guide: [MODEL_RETRIEVAL.md](MODEL_RETRIEVAL.md)

Files:
- `registry.json` — release registry entry (canonical ML registry: `../ml/model_registry.json`)
- `MODEL_METADATA.json` — checkpoint metadata
- `MODEL_CHECKSUM.sha256` / `checksums.sha256` — SHA-256 of the checkpoint
- `PREPROCESSING_REFERENCE.md` — preprocessing contract

Academic experimental use only; not clinically validated.
