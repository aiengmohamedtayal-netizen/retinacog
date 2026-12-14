# RetinaCog ML Provenance & Authoritative Artifact Mapping

> Documenting exact source provenance from the RetinaCog AI315 repository-ready bundle (`15_repository_ready/`, authoritative Phases 02–05) and final model artifact (`08_final_model/`).

## 1. Branching Strategy & Git Workflow

- **Strategy Used:** **Strategy B** (`feature/phase-06-backend` branched from `feature/phase-06-frontend`).
- **Rationale:** Pull Request #1 (`feature/phase-06-frontend` -> `main`, titled `Phase 06: RetinaCog React Frontend`) remained `OPEN` awaiting review. Branching from `feature/phase-06-frontend` preserved the complete React frontend contract and TypeScript types for backend HTTP integration without rewriting existing commit history or auto-merging unreviewed work.

## 2. Authoritative Model Checkpoint

| Field | Authoritative Value |
| :--- | :--- |
| Architecture | `EfficientNet-B0` (`torchvision.models.efficientnet_b0`, `dropout=0.2`, 5 output logits) |
| Stage / Epoch | Stage B fine-tuning (`stage_b_fine_tuning`), epoch `19` |
| Checkpoint File | `best_model.pth` |
| Size | `41,720,277` bytes |
| SHA-256 | `fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a` |
| Checkpoint Format | `retinacog-phase03-1` (verified via size + SHA-256 before deserialization) |
| Reference Precision | `float32` |
| Validation Macro F1 | `0.5725` |
| Internal Test Accuracy | `0.7678` (`400/521`, `float32`) |
| External IDRiD Accuracy | `~45%` (`234/516`, `0.4535`, known Domain Shift) |
| Source Drive Location | `08_final_model/best_model.pth` & `15_repository_ready/` |

## 3. Backend ML Module-to-Source Mapping

All backend ML modules live under `apps/api/src/retinacog_api/ml/` and preserve verified numerical logic from `15_repository_ready/src/` (whose file hashes match `11_source_code/`). Hard-coded Drive paths and Google Colab environment dependencies were removed, imports converted to package-relative Python imports, and strict type hints added.

| Backend Module | Authoritative Source File(s) | Source SHA-256 | Verified Behavior Preserved |
| :--- | :--- | :--- | :--- |
| `ml/preprocessing.py` | `15_repository_ready/src/phase02/retinacog_data.py`<br>`15_repository_ready/src/phase02/retinacog_torch.py`<br>`15_repository_ready/configs/phase02_config.json` | `0bfd74bb5d2479ce1bc233434449b6f9f389b0ba082397ce8f9aad107807a3a5`<br>`d13633027413505f2543bb591384e0eb01a11bcc101c129c27782b008f754bd8`<br>`7df46cfbfb035a929dca3740a23e8bf7b71e865304abc1fba90cba7d69639329` | Grayscale dark-border bounding crop (`threshold=7`, fallback if tiny), aspect-ratio-preserving resize with black zero-padding to `224x224`, bilinear resize, ImageNet mean `[0.485, 0.456, 0.406]` / std `[0.229, 0.224, 0.225]`, RGB `float32` tensor; zero training augmentations, zero CLAHE. |
| `ml/model.py` | `15_repository_ready/src/phase03/model.py`<br>`15_repository_ready/src/phase03/checkpoint.py`<br>`15_repository_ready/configs/model.yaml` | `3a0dd05b125e03927f43e11064b1cc385351cd226d9b8a5a69e27841a5dd2b13`<br>`40698964e51108a8c76c0bd21e4707892a3093c5e057c422eb61baf418dcc7cb`<br>`ed89006fce449a10cfec25f337d4b1bd6665c3218cdaf3221c0f6173085aa5a7` | `RetinaCogClassifier` wrapping `torchvision.models.efficientnet_b0(weights=None)` with `nn.Dropout(p=0.2)` + `nn.Linear(1280, 5)`, metadata validation (`stage`, `epoch`, `num_classes`, `class_mapping`), strict `model.eval()` and frozen `requires_grad=False`. Note on PyTorch `2.15`: `best_model.pth` includes `rng_state` metadata, so SHA-256 + byte-size verification always runs *before* `torch.load` (`weights_only=True` attempted first, falling back cleanly to `weights_only=False` on hash-verified archives). |
| `ml/inference.py` | `15_repository_ready/src/phase05/inference_adapter.py`<br>`15_repository_ready/src/phase05/cognitive_engine.py` | `5f7a4b6499b85bd142b26b0e183a3b5b374311376b235ed56a473e82d60dbcc1`<br>`7108aac1e0e7f8bd52bb39153452cbd4afe8279c3572581d77b70a662f252d33` | Frozen `float32` forward pass using `torch.inference_mode()` yielding 5 raw logits in `[No_DR, Mild, Moderate, Severe, Proliferate_DR]` index order. |
| `ml/calibration.py` | `15_repository_ready/src/phase05/calibration.py`<br>`15_repository_ready/data/temperature.json` | `6f455c32757259e35c8dcb76c1d54c719a4d07ada1164f43b0a78c70ed5c5131`<br>`147865ddbdde59640b58d72b2d236d468c2903f13eafed9bcfeca21eac60e0c4` | Post-hoc Temperature Scaling with `T = 0.9135`: `calibrated_logits = raw_logits / T`, numerically stable softmax for both raw and calibrated probabilities. |
| `ml/uncertainty.py` | `15_repository_ready/src/phase05/uncertainty.py` | `c9bc4e4b6f97d7d0d8c855ca45b34b3334278d855c73e636e5d47592b1672f8a` | `confidence = max(calibrated_probabilities)` and normalized Shannon entropy `-sum(p_i * log(p_i + eps)) / log(5)` clamped safely to `[0.0, 1.0]`. |
| `ml/review_policy.py` | `15_repository_ready/src/phase05/review_policy.py`<br>`15_repository_ready/configs/review_policy.yaml` | `118ae0caccdfb05502151668d46997b26334dbce468a4bb7a6d37f57665c13ef`<br>`05ccbb56a89ff1c0319e43409d2a16c8ee988ae28f637b517fb4c23351c3613a` | Rule `confidence < 0.40 OR normalized_entropy > 0.45`, returning explicit non-diagnostic flags (`LOW_CONFIDENCE`, `HIGH_ENTROPY`, `LOW_CONFIDENCE_AND_HIGH_ENTROPY`, `EXPLANATION_UNAVAILABLE`, `NO_REVIEW_FLAG`). |
| `ml/gradcam.py` | `15_repository_ready/src/phase05/gradcam.py`<br>`15_repository_ready/src/phase05/visualization.py`<br>`15_repository_ready/src/phase05/utils.py` | `e6b3bdde2931734e7c1909422032d211a449c96c859bf042e000e062b4119c08`<br>`ec36286220229285249b0ff5e2813eac5db2906949c01b0409d8238ca129b765`<br>`8a21aff0d40d1bed57da048fe61b4e020a799c1ed6cfc797f18853e249f05730` | Target layer `features[-1]`, gradient computation on raw target-class logit with `torch.enable_grad()`, ReLU, safe `[0, 1]` normalization (zero-map safe), bilinear resize back to display space, request-scoped hook removal, colormap heatmap & overlay PNG generation. |
| `ml/cognitive_engine.py` | `15_repository_ready/src/phase05/cognitive_engine.py`<br>`15_repository_ready/configs/cognitive_engine.yaml` | `7108aac1e0e7f8bd52bb39153452cbd4afe8279c3572581d77b70a662f252d33`<br>`f0af29d0be0b540e84c87598d10f520539f076ca1385b99301070bee6ec056ce` | Coordinates preprocessing -> inference -> calibration -> uncertainty -> review policy -> Grad-CAM with a threading lock around forward/backward hooks and graceful degradation when explanation fails (`EXPLANATION_UNAVAILABLE`). |

## 4. Deviations & Refinements Required for Production Serving

1. **Hook Thread Safety:** `ml/cognitive_engine.py` wraps Grad-CAM execution in `self._gradcam_lock` (`threading.Lock`) and unregisters hooks inside `GradCAM.__exit__` so concurrent requests cannot collide on `features[-1]` activations or gradients.
2. **Derivative Privacy & EXIF Stripping:** Returned image derivatives (`originalImageUrl`, `gradcamHeatmapUrl`, `gradcamOverlayUrl`) are encoded as transient in-memory PNG data URIs after stripping EXIF metadata and applying orientation normalization, rather than writing user uploads or local filesystem paths to disk.
3. **Checkpoint Integrity Gate:** Before invoking `torch.load`, `services/artifact_service.py` verifies both exact file size (`41,720,277` bytes) and SHA-256 (`fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a`).
