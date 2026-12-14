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
import { ApiClient, apiClient } from "./api-client";
import type { AnalysisService } from "./analysis-service";

/**
 * Future FastAPI HTTP client implementation of AnalysisService.
 * Endpoints contracted for Phase 07+:
 * - GET  /health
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
    const raw = await this.client.request<Record<string, unknown>>("/health", { method: "GET" });
    return {
      status: raw.status === "ok" || raw.status === "healthy" ? "online" : "degraded",
      mode: "api",
      modelLoaded: Boolean(raw.model_loaded ?? raw.modelLoaded ?? false),
      modelVersion: String(raw.model_version ?? raw.modelVersion ?? MODEL_CONFIG.modelVersion),
      checkedAtIso: new Date().toISOString(),
      message: "متصل بخدمة الاستدلال الخلفية عبر FastAPI.",
    };
  }

  async getModelInfo(): Promise<ModelInfoResponse> {
    const raw = await this.client.request<Record<string, unknown>>("/api/v1/model", {
      method: "GET",
    });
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
        raw.internal_test_accuracy ??
          raw.internalTestAccuracy ??
          MODEL_CONFIG.internalTestAccuracy,
      ),
      internalTestFraction: String(
        raw.internal_test_fraction ??
          raw.internalTestFraction ??
          MODEL_CONFIG.internalTestFraction,
      ),
      internalEvaluationPrecision: String(
        raw.internal_evaluation_precision ??
          raw.internalEvaluationPrecision ??
          MODEL_CONFIG.internalEvaluationPrecision,
      ),
      externalIdridAccuracyApprox: Number(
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
      checkpointHash: raw.checkpoint_hash ? String(raw.checkpoint_hash) : undefined,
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

    payload.onStageChange?.("processing");
    const raw = await this.client.request<Record<string, unknown>>("/api/v1/analyze", {
      method: "POST",
      body: formData,
    });

    const adapted = adaptAnalysisResponse(raw);
    return {
      ...adapted,
      originalImageUrl: adapted.originalImageUrl ?? payload.localPreviewUrl,
      isMockData: false,
    };
  }
}
