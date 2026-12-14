export type ReviewUiStatus =
  | "REVIEW_REQUIRED"
  | "NO_REVIEW_FLAG"
  | "ANALYSIS_FAILED"
  | "EXPLANATION_UNAVAILABLE";

export type MockScenarioId =
  | "high_confidence"
  | "review_required"
  | "high_entropy"
  | "gradcam_unavailable"
  | "api_failure";

export type AnalysisStage =
  | "idle"
  | "uploading"
  | "processing"
  | "success"
  | "error";

export interface AnalysisResponse {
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
  /** Frontend metadata indicating whether this response came from the mock adapter */
  isMockData?: boolean;
  scenarioId?: MockScenarioId;
  calibrationTemperature?: number;
  gradcamTargetLayer?: string;
  explanationAvailable?: boolean;
  processingTimeMs?: number;
}

export interface ModelInfoResponse {
  architecture: string;
  modelVersion: string;
  preprocessingVersion: string;
  inputSpec: string;
  classCount: number;
  trainingApproach: string;
  bestStage: string;
  bestEpoch: number;
  bestValidationMacroF1: number;
  internalTestAccuracy: number;
  internalTestFraction: string;
  internalEvaluationPrecision: string;
  externalIdridAccuracyApprox: number;
  knownLimitation: string;
  calibrationMethod: string;
  calibrationTemperature: number;
  gradcamTargetLayer: string;
  confidenceThreshold: number;
  entropyThreshold: number;
  checkpointHash?: string;
  isMockData?: boolean;
}

export interface AnalyzeRequestPayload {
  file: File;
  localPreviewUrl?: string;
  /** Used only by MockAnalysisService for deterministic UI scenario testing */
  mockScenario?: MockScenarioId;
  gradcamTargetClass?: number;
  signal?: AbortSignal;
  onStageChange?: (stage: "uploading" | "processing") => void;
}

export interface UploadValidationResult {
  valid: boolean;
  errorCode?: "EMPTY_FILE" | "INVALID_TYPE" | "FILE_TOO_LARGE";
  errorMessage?: string;
}
