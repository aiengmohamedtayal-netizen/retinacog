# RetinaCog Future FastAPI Integration Contract

This frontend isolates all data access behind the `AnalysisService` interface ([`apps/web/src/services/analysis-service.ts`](../src/services/analysis-service.ts)).

- **Phase 06 (Current Default)**: `MockAnalysisService` (`VITE_DATA_MODE=mock`) returns deterministic fixtures from [`apps/web/src/features/analysis/fixtures/mock-scenarios.ts`](../src/features/analysis/fixtures/mock-scenarios.ts).
- **Phase 07+ (Future Backend)**: Set `VITE_DATA_MODE=api` and `VITE_API_BASE_URL=http://127.0.0.1:8000` to switch seamlessly to `HttpAnalysisService` ([`apps/web/src/services/http-analysis-service.ts`](../src/services/http-analysis-service.ts)) with zero changes to presentation components.

---

## Expected Endpoints

### 1. `GET /health`
Returns service readiness and loaded model metadata.
```json
{
  "status": "ok",
  "model_loaded": true,
  "model_version": "retinacog-effnetb0-stageB-e19"
}
```

### 2. `GET /api/v1/model`
Returns verified model configuration and calibration parameters (`EfficientNet-B0`, `RGB 224×224`, `Stage B` Epoch `19`, Validation Macro F1 `0.5725`, Internal Test Accuracy `0.7678 = 400/521` at `float32`, Calibration Temperature `0.9135`, Confidence threshold `0.40`, Entropy threshold `0.45`, Grad-CAM `features[-1]`, External `IDRiD` ~`45%`, known limitation `Domain Shift`).

### 3. `POST /api/v1/analyze`
Accepts `multipart/form-data` with field `file` (`image/jpeg` or `image/png`).

The frontend response adapter (`adaptAnalysisResponse` in [`apps/web/src/features/analysis/schemas/validation.ts`](../src/features/analysis/schemas/validation.ts)) accepts either `camelCase` or FastAPI `snake_case` keys matching:

```ts
type AnalysisResponse = {
  analysisId: string;
  predictedClassIndex: number;
  predictedClassName: string;
  predictedClassDisplayName: string;
  logits?: number[];
  rawProbabilities: number[];
  calibratedProbabilities: number[];
  calibrationApplied: boolean;
  confidence: number;
  normalizedEntropy: number;
  reviewRequired: boolean;
  reviewReasons: string[];
  confidenceThreshold: number;
  entropyThreshold: number;
  gradcamTargetClass: number;
  originalImageUrl?: string;
  gradcamHeatmapUrl?: string;
  gradcamOverlayUrl?: string;
  warnings: string[];
  modelVersion: string;
  checkpointHash?: string;
  preprocessingVersion: string;
};
```

## Security & Validation Reminder

Client-side MIME, extension, and file-size validation exist solely for responsive UX. The FastAPI backend **must** independently verify magic bytes, dimensions, size caps, rate limits, and ephemeral memory handling.

## Single Source of Truth for Model Config

All model benchmark constants are centralized in [`apps/web/src/config/model.ts`](../src/config/model.ts).
