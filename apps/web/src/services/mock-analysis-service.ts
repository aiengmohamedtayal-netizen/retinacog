import { MODEL_CONFIG } from "@/config/model";
import { getMockFixtureByScenario } from "@/features/analysis/fixtures/mock-scenarios";
import type {
  AnalysisResponse,
  AnalyzeRequestPayload,
  MockScenarioId,
  ModelInfoResponse,
} from "@/features/analysis/types/analysis";
import { devLogger } from "@/lib/logger";
import type { SystemHealthStatus } from "@/types/common";
import { ApiClientError } from "./api-client";
import type { AnalysisService } from "./analysis-service";

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function resolveDeterministicScenario(file: File, requested?: MockScenarioId): MockScenarioId {
  if (requested) return requested;

  const lowerName = file.name.toLowerCase();
  if (lowerName.includes("error") || lowerName.includes("fail")) return "api_failure";
  if (lowerName.includes("nocam") || lowerName.includes("no-cam")) return "gradcam_unavailable";
  if (lowerName.includes("entropy")) return "high_entropy";
  if (lowerName.includes("review") || lowerName.includes("moderate")) return "review_required";
  if (lowerName.includes("clear") || lowerName.includes("normal")) return "high_confidence";

  // Deterministic fallback based on filename length + file size parity (never random)
  const checksum = (file.name.length + file.size) % 3;
  if (checksum === 0) return "high_confidence";
  if (checksum === 1) return "review_required";
  return "high_entropy";
}

export interface MockServiceOptions {
  stepDelayMs?: number;
}

/**
 * Deterministic mock implementation of AnalysisService used during Phase 06 frontend development.
 * Keeps UI components completely decoupled from mock fixtures so swapping to HttpAnalysisService
 * requires zero presentation rewrites.
 */
export class MockAnalysisService implements AnalysisService {
  readonly mode = "mock" as const;
  private readonly stepDelayMs: number;

  constructor(options: MockServiceOptions = {}) {
    this.stepDelayMs = options.stepDelayMs ?? 380;
  }

  async getHealth(): Promise<SystemHealthStatus> {
    return {
      status: "mock_ready",
      mode: "mock",
      modelLoaded: true,
      modelVersion: MODEL_CONFIG.modelVersion,
      checkedAtIso: new Date().toISOString(),
      message: "الواجهة تعمل بوضع البيانات التجريبية المحددة (Mock Adapter) بانتظار ربط FastAPI.",
    };
  }

  async getModelInfo(): Promise<ModelInfoResponse> {
    return {
      architecture: MODEL_CONFIG.architecture,
      modelVersion: MODEL_CONFIG.modelVersion,
      preprocessingVersion: MODEL_CONFIG.preprocessingVersion,
      inputSpec: MODEL_CONFIG.inputSpec,
      classCount: MODEL_CONFIG.classCount,
      trainingApproach: MODEL_CONFIG.trainingApproach,
      bestStage: MODEL_CONFIG.bestStage,
      bestEpoch: MODEL_CONFIG.bestEpoch,
      bestValidationMacroF1: MODEL_CONFIG.bestValidationMacroF1,
      internalTestAccuracy: MODEL_CONFIG.internalTestAccuracy,
      internalTestFraction: MODEL_CONFIG.internalTestFraction,
      internalEvaluationPrecision: MODEL_CONFIG.internalEvaluationPrecision,
      externalIdridAccuracyApprox: MODEL_CONFIG.externalIdridAccuracyApprox,
      knownLimitation: MODEL_CONFIG.knownLimitation,
      calibrationMethod: MODEL_CONFIG.calibrationMethod,
      calibrationTemperature: MODEL_CONFIG.calibrationTemperature,
      gradcamTargetLayer: MODEL_CONFIG.gradcamTargetLayer,
      confidenceThreshold: MODEL_CONFIG.confidenceThreshold,
      entropyThreshold: MODEL_CONFIG.entropyThreshold,
      checkpointHash: MODEL_CONFIG.checkpointHashPlaceholder,
      isMockData: true,
    };
  }

  async getDemoResult(scenario: Exclude<MockScenarioId, "api_failure">): Promise<AnalysisResponse> {
    return getMockFixtureByScenario(scenario);
  }

  async analyzeImage(payload: AnalyzeRequestPayload): Promise<AnalysisResponse> {
    const scenario = resolveDeterministicScenario(payload.file, payload.mockScenario);
    devLogger.info("Running deterministic mock analysis", {
      scenario,
      fileSizeBytes: payload.file.size,
      mimeType: payload.file.type,
    });

    payload.onStageChange?.("uploading");
    if (this.stepDelayMs > 0) {
      await delay(this.stepDelayMs);
    }

    payload.onStageChange?.("processing");
    if (this.stepDelayMs > 0) {
      await delay(this.stepDelayMs);
    }

    if (scenario === "api_failure") {
      throw new ApiClientError(
        "تعذّر الاتصال بمحرك الاستدلال (محاكاة خطأ API تجريبية). يمكنك إعادة المحاولة أو اختيار سيناريو آخر أو استبدال الصورة.",
        {
          statusCode: 503,
          code: "MOCK_API_FAILURE",
          recoverable: true,
        },
      );
    }

    const fixture = getMockFixtureByScenario(scenario);

    return {
      ...fixture,
      analysisId: `mock-${scenario}-${payload.file.size}`,
      originalImageUrl: payload.localPreviewUrl ?? fixture.originalImageUrl,
      isMockData: true,
      scenarioId: scenario,
    };
  }
}
