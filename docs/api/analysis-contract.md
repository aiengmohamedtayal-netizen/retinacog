# RetinaCog API & Frontend Integration Contract

> Authoritative HTTP contract shared between the FastAPI backend (`apps/api/`) and the React frontend (`apps/web/`). Exported OpenAPI 3.1 schema lives in [openapi.json](./openapi.json).

## 1. Non-Clinical Disclaimer

RetinaCog is an **experimental academic research tool** (Course AI315 — Computational Cognitive Science). API outputs, probabilities, confidence scores, normalized entropy, review flags, and Grad-CAM maps are **not** medical diagnoses, clinical assessments, or lesion detections.

## 2. Base URL & Environment Mode

Frontend (`apps/web/`):
- `VITE_ANALYSIS_MODE=mock|http` (backward-compatible alias: `VITE_DATA_MODE=mock|api`)
- `VITE_API_BASE_URL=http://localhost:8000`
- `VITE_MAX_UPLOAD_MB=10`

Backend (`apps/api/`):
- `RETINACOG_CORS_ORIGINS=http://localhost:5173`
- `RETINACOG_MAX_UPLOAD_MB=10`
- `RETINACOG_PRECISION=float32`
- `RETINACOG_TEMPERATURE=0.9135`
- `RETINACOG_CONFIDENCE_THRESHOLD=0.40`
- `RETINACOG_ENTROPY_THRESHOLD=0.45`

## 3. Endpoints

### `GET /health` (Liveness)
Does **not** require model initialization. Returns HTTP `200`:

```json
{
  "status": "ok",
  "service": "retinacog-api",
  "version": "0.6.0"
}
```

### `GET /ready` (Readiness)
Verifies model weights, SHA-256 checksum, class mapping, preprocessing pipeline, calibration module, and Grad-CAM target layer (`features[-1]`). Returns HTTP `200` when ready or `503` when not ready:

```json
{
  "status": "ready",
  "ready": true,
  "checks": {
    "modelLoaded": true,
    "hashVerified": true,
    "classMappingLoaded": true,
    "preprocessingReady": true,
    "calibrationReady": true,
    "gradcamLayerVerified": true
  },
  "device": "cpu",
  "precision": "float32"
}
```

### `GET /api/v1/model`
Returns verified static and runtime model metadata using camelCase fields:
- `projectName`, `academicNotice`
- `architecture` (`"EfficientNet-B0"`), `inputShape` (`[3, 224, 224]`)
- `classes` (5 items ordered `0..4`: `No_DR`, `Mild`, `Moderate`, `Severe`, `Proliferate_DR`)
- `modelVersion`, `bestStage` (`"Stage B"`), `bestEpoch` (`19`), `checkpointSha256`, `precision` (`"float32"`), `device`
- `calibrationTemperature` (`0.9135`), `confidenceThreshold` (`0.40`), `entropyThreshold` (`0.45`), `gradcamTargetLayer` (`"features[-1]"`)
- `knownLimitations`, `internalTestMetric` (`0.7678`, `400/521`), `externalIdridMetric` (`~45%`, Domain Shift)

### `POST /api/v1/analyze`
Accepts `multipart/form-data`:
- `file` (required): JPEG (`image/jpeg`) or PNG (`image/png`) up to `RETINACOG_MAX_UPLOAD_MB` (default `10` MB). Decompression bombs, empty payloads, invalid signatures, and MIME mismatches are rejected safely.
- `gradcam_target_class` (optional query/form field, integer `0..4`; defaults to predicted class).

Returns HTTP `200` matching frontend `AnalysisResponse` (`camelCase`):

```json
{
  "analysisId": "rc-f7551f03e0fc4ef7",
  "predictedClassIndex": 0,
  "predictedClassName": "No_DR",
  "predictedClassDisplayName": "لا توجد مؤشرات ظاهرة لاعتلال الشبكية السكري",
  "logits": [0.7073, -0.1430, -0.1094, -0.2694, -0.5380],
  "rawProbabilities": [0.3947, 0.1686, 0.1744, 0.1486, 0.1136],
  "calibratedProbabilities": [0.4163, 0.1641, 0.1702, 0.1429, 0.1065],
  "calibrationApplied": true,
  "calibrationStatus": "applied",
  "confidence": 0.4163,
  "normalizedEntropy": 0.9192,
  "reviewRequired": true,
  "reviewReasons": ["HIGH_ENTROPY"],
  "reviewStatus": "REVIEW_REQUIRED",
  "confidenceThreshold": 0.40,
  "entropyThreshold": 0.45,
  "gradcamTargetClass": 0,
  "gradcamTargetLayer": "features[-1]",
  "explanationAvailable": true,
  "originalImageUrl": "data:image/png;base64,...",
  "gradcamHeatmapUrl": "data:image/png;base64,...",
  "gradcamOverlayUrl": "data:image/png;base64,...",
  "warnings": ["توضح Grad-CAM المناطق التي أثرت في قرار النموذج، ولا تمثل تحديدًا مؤكدًا للآفات."],
  "modelVersion": "retinacog-efficientnet-b0-stageB-ep19",
  "checkpointHash": "fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a",
  "preprocessingVersion": "phase02-eval-v1",
  "calibrationTemperature": 0.9135,
  "device": "cpu",
  "precision": "float32",
  "processingTimeMs": 668.12
}
```

#### Contract Invariants
1. `predictedClassIndex` is an integer in `0..4`.
2. `rawProbabilities` and `calibratedProbabilities` always contain exactly 5 finite floats in `[0.0, 1.0]`, each summing to `1.0 ± 1e-4`.
3. `confidence` is `max(calibratedProbabilities)` in `[0.0, 1.0]`; `normalizedEntropy` is in `[0.0, 1.0]`.
4. `reviewRequired = (confidence < 0.40) || (normalizedEntropy > 0.45) || !explanationAvailable`.
5. Permitted `reviewReasons` values: `LOW_CONFIDENCE`, `HIGH_ENTROPY`, `LOW_CONFIDENCE_AND_HIGH_ENTROPY`, `EXPLANATION_UNAVAILABLE`, `INPUT_COMPATIBILITY_UNVERIFIED`, `ANALYSIS_FAILURE`, or `NO_REVIEW_FLAG` (status only; never `SAFE`, `HEALTHY`, or `DIAGNOSIS_CONFIRMED`).
6. Image derivatives strip EXIF metadata, preserve orientation, and never leak filesystem paths or upload filenames.

## 4. Standardized Error Contract

All non-2xx errors return structured JSON (no stack traces, paths, or secrets):

```json
{
  "error": {
    "code": "INVALID_IMAGE",
    "message": "تعذّرت قراءة ملف الصورة. يُرجى التأكد من أن الملف صورة صالحة غير تالفة.",
    "requestId": "req-12345",
    "details": {}
  }
}
```

Supported `error.code` values:
- `INVALID_IMAGE` (`400`)
- `EMPTY_FILE` (`400`)
- `INVALID_TARGET_CLASS` (`400` / `422`)
- `FILE_TOO_LARGE` (`413`)
- `UNSUPPORTED_MEDIA_TYPE` (`415`)
- `MODEL_NOT_READY` (`503`)
- `SERVICE_UNAVAILABLE` (`503`)
- `MODEL_INFERENCE_FAILED` (`500`)
- `EXPLANATION_FAILED` (`500` when requested strictly; normal flow degrades to `EXPLANATION_UNAVAILABLE`)
- `INTERNAL_ERROR` (`500`)
