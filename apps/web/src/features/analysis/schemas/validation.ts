import { APP_ENV } from "@/config/env";
import { MODEL_CONFIG } from "@/config/model";
import { formatFileSize } from "@/lib/formatters";
import type { AnalysisResponse, UploadValidationResult } from "../types/analysis";
import { getClassByIndex } from "../utils/class-labels";

function hasAllowedExtension(fileName: string): boolean {
  const lower = fileName.trim().toLowerCase();
  return APP_ENV.allowedExtensions.some((ext) => lower.endsWith(ext));
}

function hasAllowedMimeType(mimeType: string): boolean {
  if (!mimeType) return false;
  const normalized = mimeType.trim().toLowerCase();
  return (APP_ENV.allowedMimeTypes as readonly string[]).includes(normalized);
}

/**
 * Client-side validation for uploaded retinal images.
 * Note: Frontend validation improves UX only and does NOT replace backend validation.
 */
export function validateRetinalImageFile(
  file: Pick<File, "name" | "type" | "size">,
  maxBytes: number = APP_ENV.maxUploadBytes,
): UploadValidationResult {
  if (!file || file.size <= 0) {
    return {
      valid: false,
      errorCode: "EMPTY_FILE",
      errorMessage: "الملف المحدد فارغ أو تالف. يُرجى اختيار صورة صالحة بصيغة JPG أو JPEG أو PNG.",
    };
  }

  const extOk = hasAllowedExtension(file.name);
  const mimeOk = hasAllowedMimeType(file.type);

  if (!extOk || !mimeOk) {
    return {
      valid: false,
      errorCode: "INVALID_TYPE",
      errorMessage: "صيغة الملف غير مدعومة. الصيغ المقبولة حاليًا هي JPG و JPEG و PNG فقط.",
    };
  }

  if (file.size > maxBytes) {
    return {
      valid: false,
      errorCode: "FILE_TOO_LARGE",
      errorMessage: `حجم الصورة (${formatFileSize(file.size)}) يتجاوز الحد الأقصى المسموح به في الواجهة (${formatFileSize(maxBytes)}).`,
    };
  }

  return { valid: true };
}

/**
 * Normalizes and validates an incoming AnalysisResponse (from either mock or future FastAPI).
 * Supports both camelCase and future snake_case FastAPI payloads without changing UI components.
 */
export function adaptAnalysisResponse(raw: Record<string, unknown>): AnalysisResponse {
  const pick = <T,>(camel: string, snake: string, fallback: T): T => {
    if (raw[camel] !== undefined && raw[camel] !== null) return raw[camel] as T;
    if (raw[snake] !== undefined && raw[snake] !== null) return raw[snake] as T;
    return fallback;
  };

  const rawPredictedIndex = Number(pick("predictedClassIndex", "predicted_class_index", 0));
  const predictedClassDef = getClassByIndex(rawPredictedIndex);

  const normalizeProbs = (input: unknown): number[] => {
    if (!Array.isArray(input) || input.length !== MODEL_CONFIG.classCount) {
      return [0, 0, 0, 0, 0];
    }
    return input.map((v) => {
      const num = Number(v);
      return Number.isFinite(num) ? Math.min(1, Math.max(0, num)) : 0;
    });
  };

  const calibratedProbabilities = normalizeProbs(
    pick("calibratedProbabilities", "calibrated_probabilities", [0, 0, 0, 0, 0]),
  );
  const rawProbabilities = normalizeProbs(
    pick("rawProbabilities", "raw_probabilities", calibratedProbabilities),
  );

  const confidenceValue = Number(
    pick("confidence", "confidence", Math.max(...calibratedProbabilities, 0)),
  );
  const entropyValue = Number(pick("normalizedEntropy", "normalized_entropy", 0));
  const confidenceThreshold = Number(
    pick("confidenceThreshold", "confidence_threshold", MODEL_CONFIG.confidenceThreshold),
  );
  const entropyThreshold = Number(
    pick("entropyThreshold", "entropy_threshold", MODEL_CONFIG.entropyThreshold),
  );

  const reviewReasonsRaw = pick<unknown>("reviewReasons", "review_reasons", []);
  const reviewReasons = Array.isArray(reviewReasonsRaw)
    ? reviewReasonsRaw.map((item) => String(item))
    : [];

  const warningsRaw = pick<unknown>("warnings", "warnings", []);
  const warnings = Array.isArray(warningsRaw) ? warningsRaw.map((item) => String(item)) : [];

  const logitsRaw = pick<unknown>("logits", "logits", undefined);
  const logits =
    Array.isArray(logitsRaw) && logitsRaw.length === MODEL_CONFIG.classCount
      ? logitsRaw.map((n) => Number(n))
      : undefined;

  return {
    analysisId: String(pick("analysisId", "analysis_id", "rc-unknown")),
    predictedClassIndex: predictedClassDef.index,
    predictedClassName: String(
      pick("predictedClassName", "predicted_class_name", predictedClassDef.code),
    ),
    predictedClassDisplayName: String(
      pick("predictedClassDisplayName", "predicted_class_display_name", predictedClassDef.arabicLabel),
    ),
    logits,
    rawProbabilities,
    calibratedProbabilities,
    calibrationApplied: Boolean(pick("calibrationApplied", "calibration_applied", true)),
    confidence: Number.isFinite(confidenceValue) ? Math.min(1, Math.max(0, confidenceValue)) : 0,
    normalizedEntropy: Number.isFinite(entropyValue) ? Math.min(1, Math.max(0, entropyValue)) : 0,
    reviewRequired: Boolean(pick("reviewRequired", "review_required", false)),
    reviewReasons,
    confidenceThreshold: Number.isFinite(confidenceThreshold)
      ? confidenceThreshold
      : MODEL_CONFIG.confidenceThreshold,
    entropyThreshold: Number.isFinite(entropyThreshold)
      ? entropyThreshold
      : MODEL_CONFIG.entropyThreshold,
    gradcamTargetClass: Number(
      pick("gradcamTargetClass", "gradcam_target_class", predictedClassDef.index),
    ),
    originalImageUrl: pick<string | undefined>("originalImageUrl", "original_image_url", undefined),
    gradcamHeatmapUrl: pick<string | undefined>("gradcamHeatmapUrl", "gradcam_heatmap_url", undefined),
    gradcamOverlayUrl: pick<string | undefined>("gradcamOverlayUrl", "gradcam_overlay_url", undefined),
    warnings,
    modelVersion: String(pick("modelVersion", "model_version", MODEL_CONFIG.modelVersion)),
    checkpointHash: pick<string | undefined>(
      "checkpointHash",
      "checkpoint_hash",
      MODEL_CONFIG.checkpointHashPlaceholder,
    ),
    preprocessingVersion: String(
      pick("preprocessingVersion", "preprocessing_version", MODEL_CONFIG.preprocessingVersion),
    ),
    isMockData: Boolean(pick("isMockData", "is_mock_data", false)),
    calibrationTemperature: Number(
      pick("calibrationTemperature", "calibration_temperature", MODEL_CONFIG.calibrationTemperature),
    ),
    gradcamTargetLayer: String(
      pick("gradcamTargetLayer", "gradcam_target_layer", MODEL_CONFIG.gradcamTargetLayer),
    ),
  };
}
