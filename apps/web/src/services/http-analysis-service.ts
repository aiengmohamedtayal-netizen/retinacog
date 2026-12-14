import { MODEL_CONFIG } from "@/config/model";
import { getMockFixtureByScenario } from "@/features/analysis/fixtures/mock-scenarios";
import { adaptAnalysisResponse } from "@/features/analysis/schemas/validation";
import type {
  AnalysisResponse,
  AnalyzeRequestPayload,
  MockScenarioId,
  ModelInfoResponse,
} from "@/features/analysis/types/analysis";
import type { SystemHealthStatus } from "@/types/common";
import { ApiClient, ApiClientError, apiClient } from "./api-client";
import type { AnalysisService } from "./analysis-service";

function assertFiniteVector(value: unknown, field: string): void {
  if (!Array.isArray(value) || value.length !== MODEL_CONFIG.classCount) {
    throw new ApiClientError(`تنسيق استجابة الخادم غير صالح (${field}).`, {
      statusCode: 502,
      code: "INVALID_API_RESPONSE",
      recoverable: true,
    });
  }
  for (const item of value) {
    if (typeof item !== "number" || !Number.isFinite(item) || item < -1e-6 || item > 1 + 1e-6) {
      throw new ApiClientError(`قيم الاحتمالات في استجابة الخادم غير صالحة (${field}).`, {
        statusCode: 502,
        code: "INVALID_API_RESPONSE",
        recoverable: true,
      });
    }
  }
}

export function validateHttpAnalysisPayload(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new ApiClientError("استجابة التحليل من الخادم ليست كائن JSON صالحًا.", {
      statusCode: 502,
      code: "INVALID_API_RESPONSE",
      recoverable: true,
    });
  }
  const obj = raw as Record<string, unknown>;
  const classIndex = obj.predictedClassIndex ?? obj.predicted_class_index;
  if (
    typeof classIndex !== "number" ||
    !Number.isInteger(classIndex) ||
    classIndex < 0 ||
    classIndex >= MODEL_CONFIG.classCount
  ) {
    throw new ApiClientError("مؤشر الفئة المتوقعة في استجابة الخادم خارج النطاق.", {
      statusCode: 502,
      code: "INVALID_API_RESPONSE",
      recoverable: true,
    });
  }

  assertFiniteVector(
    obj.calibratedProbabilities ?? obj.calibrated_probabilities,
    "calibratedProbabilities",
  );
  assertFiniteVector(
    obj.rawProbabilities ?? obj.raw_probabilities ?? obj.calibratedProbabilities ?? obj.calibrated_probabilities,
    "rawProbabilities",
  );

  const conf = obj.confidence;
  const ent = obj.normalizedEntropy ?? obj.normalized_entropy;
  if (typeof conf !== "number" || !Number.isFinite(conf) || conf < -1e-6 || conf > 1 + 1e-6) {
    throw new ApiClientError("قيمة الثقة في استجابة الخادم غير صالحة.", {
      statusCode: 502,
      code: "INVALID_API_RESPONSE",
      recoverable: true,
    });
  }
  if (typeof ent !== "number" || !Number.isFinite(ent) || ent < -1e-6 || ent > 1 + 1e-6) {
    throw new ApiClientError("قيمة الإنتروبيا المعيارية في استجابة الخادم غير صالحة.", {
      statusCode: 502,
      code: "INVALID_API_RESPONSE",
      recoverable: true,
    });
  }

  return obj;
}

/**
 * FastAPI HTTP client implementation of AnalysisService.
 * Endpoints:
 * - GET  /health
 * - GET  /ready
 * - GET  /api/v1/model
 * - POST /api/v1/analyze
 */
export class HttpAnalysisService implements AnalysisService {
  readonly mode = "api" as const;
  private readonly client: ApiClient;

  constructor(client: ApiClient = apiClient) {
    this.client = client;
  }

  async getHealth(): Promise<SystemHealthStatus> {
    const healthRaw = await this.client.request<Record<string, unknown>>("/health", {
      method: "GET",
      timeoutMs: 8_000,
    });

    const isAlive = healthRaw.status === "ok" || healthRaw.status === "healthy";
    if (!isAlive) {
      return {
        status: "degraded",
        mode: "api",
        modelLoaded: false,
        modelVersion: MODEL_CONFIG.modelVersion,
        checkedAtIso: new Date().toISOString(),
        message: "خادم FastAPI في حالة متدهورة.",
      };
    }

    try {
      const readyRaw = await this.client.request<Record<string, unknown>>("/ready", {
        method: "GET",
        timeoutMs: 8_000,
      });
      const isReady = Boolean(readyRaw.ready ?? readyRaw.status === "ready");
      return {
        status: isReady ? "online" : "degraded",
        mode: "api",
        modelLoaded: isReady,
        modelVersion: MODEL_CONFIG.modelVersion,
        checkedAtIso: new Date().toISOString(),
        message: isReady
          ? "خدمة FastAPI والنموذج جاهزان للاستدلال التجريبي."
          : "الخادم متصل لكن النموذج المرجعي غير جاهز بعد.",
      };
    } catch {
      return {
        status: "degraded",
        mode: "api",
        modelLoaded: false,
        modelVersion: MODEL_CONFIG.modelVersion,
        checkedAtIso: new Date().toISOString(),
        message: "الخادم متصل لكن فحص جاهزية النموذج (/ready) لم يكتمل.",
      };
    }
  }

  async getModelInfo(): Promise<ModelInfoResponse> {
    const raw = await this.client.request<Record<string, unknown>>("/api/v1/model", {
      method: "GET",
    });
    const internalMetric = raw.internalTestMetric as Record<string, unknown> | undefined;
    const externalMetric = raw.externalIdridMetric as Record<string, unknown> | undefined;

    return {
      architecture: String(raw.architecture ?? MODEL_CONFIG.architecture),
      modelVersion: String(raw.model_version ?? raw.modelVersion ?? MODEL_CONFIG.modelVersion),
      preprocessingVersion: String(
        raw.preprocessing_version ?? raw.preprocessingVersion ?? MODEL_CONFIG.preprocessingVersion,
      ),
      inputSpec: String(raw.input_spec ?? raw.inputSpec ?? MODEL_CONFIG.inputSpec),
      classCount: Number(raw.class_count ?? raw.classCount ?? MODEL_CONFIG.classCount),
      trainingApproach: String(
        raw.training_approach ?? raw.trainingApproach ?? MODEL_CONFIG.trainingApproach,
      ),
      bestStage: String(raw.best_stage ?? raw.bestStage ?? MODEL_CONFIG.bestStage),
      bestEpoch: Number(raw.best_epoch ?? raw.bestEpoch ?? MODEL_CONFIG.bestEpoch),
      bestValidationMacroF1: Number(
        raw.best_validation_macro_f1 ??
          raw.bestValidationMacroF1 ??
          MODEL_CONFIG.bestValidationMacroF1,
      ),
      internalTestAccuracy: Number(
        internalMetric?.accuracy ??
          raw.internal_test_accuracy ??
          raw.internalTestAccuracy ??
          MODEL_CONFIG.internalTestAccuracy,
      ),
      internalTestFraction: String(
        internalMetric?.fraction ??
          raw.internal_test_fraction ??
          raw.internalTestFraction ??
          MODEL_CONFIG.internalTestFraction,
      ),
      internalEvaluationPrecision: String(
        raw.precision ??
          raw.internal_evaluation_precision ??
          raw.internalEvaluationPrecision ??
          MODEL_CONFIG.internalEvaluationPrecision,
      ),
      externalIdridAccuracyApprox: Number(
        externalMetric?.accuracy ??
          raw.external_idrid_accuracy_approx ??
          raw.externalIdridAccuracyApprox ??
          MODEL_CONFIG.externalIdridAccuracyApprox,
      ),
      knownLimitation: String(
        raw.known_limitation ?? raw.knownLimitation ?? MODEL_CONFIG.knownLimitation,
      ),
      calibrationMethod: String(
        raw.calibration_method ?? raw.calibrationMethod ?? MODEL_CONFIG.calibrationMethod,
      ),
      calibrationTemperature: Number(
        raw.calibration_temperature ??
          raw.calibrationTemperature ??
          MODEL_CONFIG.calibrationTemperature,
      ),
      gradcamTargetLayer: String(
        raw.gradcam_target_layer ?? raw.gradcamTargetLayer ?? MODEL_CONFIG.gradcamTargetLayer,
      ),
      confidenceThreshold: Number(
        raw.confidence_threshold ?? raw.confidenceThreshold ?? MODEL_CONFIG.confidenceThreshold,
      ),
      entropyThreshold: Number(
        raw.entropy_threshold ?? raw.entropyThreshold ?? MODEL_CONFIG.entropyThreshold,
      ),
      checkpointHash:
        typeof (raw.checkpointSha256 ?? raw.checkpoint_hash) === "string"
          ? String(raw.checkpointSha256 ?? raw.checkpoint_hash)
          : undefined,
      isMockData: false,
    };
  }

  async getDemoResult(scenario: Exclude<MockScenarioId, "api_failure">): Promise<AnalysisResponse> {
    return getMockFixtureByScenario(scenario);
  }

  async analyzeImage(payload: AnalyzeRequestPayload): Promise<AnalysisResponse> {
    payload.onStageChange?.("uploading");
    const formData = new FormData();
    formData.append("file", payload.file);
    if (payload.gradcamTargetClass !== undefined) {
      formData.append("gradcam_target_class", String(payload.gradcamTargetClass));
    }

    payload.onStageChange?.("processing");
    const raw = await this.client.request<unknown>("/api/v1/analyze", {
      method: "POST",
      body: formData,
      signal: payload.signal,
      timeoutMs: 60_000,
    });

    const validated = validateHttpAnalysisPayload(raw);
    const adapted = adaptAnalysisResponse(validated);
    return {
      ...adapted,
      originalImageUrl: adapted.originalImageUrl ?? payload.localPreviewUrl,
      explanationAvailable:
        typeof validated.explanationAvailable === "boolean"
          ? validated.explanationAvailable
          : Boolean(adapted.gradcamOverlayUrl || adapted.gradcamHeatmapUrl),
      processingTimeMs:
        typeof validated.processingTimeMs === "number" ? validated.processingTimeMs : undefined,
      isMockData: false,
    };
  }
}
