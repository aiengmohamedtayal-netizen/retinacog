import { MODEL_CONFIG } from "@/config/model";
import type { AnalysisResponse, MockScenarioId } from "../types/analysis";
import { SYNTHETIC_ASSETS } from "./synthetic-retinal-assets";

export interface MockScenarioMeta {
  id: MockScenarioId;
  arabicTitle: string;
  shortBadge: string;
  description: string;
}

export const MOCK_SCENARIO_LIST: readonly MockScenarioMeta[] = [
  {
    id: "high_confidence",
    arabicTitle: "ثقة عالية — بدون علم مراجعة تلقائي",
    shortBadge: "NO_REVIEW_FLAG",
    description: "عينة تجريبية ذات ثقة معايرة مرتفعة وإنتروبيا منخفضة مع توفر خريطة Grad-CAM.",
  },
  {
    id: "review_required",
    arabicTitle: "مراجعة بشرية مطلوبة — ثقة منخفضة",
    shortBadge: "REVIEW_REQUIRED",
    description: "عينة تجريبية تنخفض فيها الثقة المعايرة عن 0.40 فتُفعَّل سياسة Human-in-the-Loop.",
  },
  {
    id: "high_entropy",
    arabicTitle: "إنتروبيا مرتفعة — توزيع متشتّت",
    shortBadge: "HIGH_ENTROPY",
    description: "عينة تجريبية تتوزع احتمالاتها بين عدة فئات وتتجاوز فيها الإنتروبيا المطبّعة 0.45.",
  },
  {
    id: "gradcam_unavailable",
    arabicTitle: "تعذّر توليد Grad-CAM مع توفر التنبؤ",
    shortBadge: "EXPLANATION_UNAVAILABLE",
    description: "عينة تجريبية يعود فيها التنبؤ الرقمي دون توفر خرائط التفسير البصري.",
  },
  {
    id: "api_failure",
    arabicTitle: "محاكاة خطأ اتصال بالخادم (API)",
    shortBadge: "ANALYSIS_FAILED",
    description: "تختبر عرض حالة الخطأ القابلة للاسترداد مع خيارات إعادة المحاولة أو استبدال الصورة.",
  },
] as const;

export const MOCK_ANALYSIS_FIXTURES: Record<Exclude<MockScenarioId, "api_failure">, AnalysisResponse> = {
  high_confidence: {
    analysisId: "demo-rc-high-conf-001",
    predictedClassIndex: 0,
    predictedClassName: "No_DR",
    predictedClassDisplayName: "لا توجد مؤشرات ظاهرة لاعتلال الشبكية السكري",
    logits: [2.42, 0.48, -0.35, -1.18, -1.65],
    rawProbabilities: [0.812, 0.104, 0.048, 0.022, 0.014],
    calibratedProbabilities: [0.824, 0.098, 0.045, 0.02, 0.013],
    calibrationApplied: true,
    confidence: 0.824,
    normalizedEntropy: 0.3412,
    reviewRequired: false,
    reviewReasons: [],
    confidenceThreshold: MODEL_CONFIG.confidenceThreshold,
    entropyThreshold: MODEL_CONFIG.entropyThreshold,
    gradcamTargetClass: 0,
    originalImageUrl: SYNTHETIC_ASSETS.clear.originalUrl,
    gradcamHeatmapUrl: SYNTHETIC_ASSETS.clear.gradcamHeatmapUrl,
    gradcamOverlayUrl: SYNTHETIC_ASSETS.clear.gradcamOverlayUrl,
    warnings: [
      "هذه النتيجة مولَّدة من محوّل البيانات التجريبية للواجهة ولا تمثل استدلالًا فعليًا من النموذج.",
    ],
    modelVersion: MODEL_CONFIG.modelVersion,
    checkpointHash: MODEL_CONFIG.checkpointHashPlaceholder,
    preprocessingVersion: MODEL_CONFIG.preprocessingVersion,
    isMockData: true,
    scenarioId: "high_confidence",
    calibrationTemperature: MODEL_CONFIG.calibrationTemperature,
    gradcamTargetLayer: MODEL_CONFIG.gradcamTargetLayer,
  },

  review_required: {
    analysisId: "demo-rc-review-req-002",
    predictedClassIndex: 2,
    predictedClassName: "Moderate",
    predictedClassDisplayName: "اعتلال شبكية سكري متوسط",
    logits: [0.62, 0.58, 0.81, 0.12, -0.44],
    rawProbabilities: [0.244, 0.235, 0.296, 0.148, 0.077],
    calibratedProbabilities: [0.239, 0.228, 0.362, 0.114, 0.057],
    calibrationApplied: true,
    confidence: 0.362,
    normalizedEntropy: 0.8192,
    reviewRequired: true,
    reviewReasons: ["LOW_CONFIDENCE", "HIGH_ENTROPY", "DOMAIN_SHIFT_CAUTION"],
    confidenceThreshold: MODEL_CONFIG.confidenceThreshold,
    entropyThreshold: MODEL_CONFIG.entropyThreshold,
    gradcamTargetClass: 2,
    originalImageUrl: SYNTHETIC_ASSETS.moderate.originalUrl,
    gradcamHeatmapUrl: SYNTHETIC_ASSETS.moderate.gradcamHeatmapUrl,
    gradcamOverlayUrl: SYNTHETIC_ASSETS.moderate.gradcamOverlayUrl,
    warnings: [
      "تم تفعيل سياسة المراجعة البشرية التجريبية بسبب انخفاض الثقة المعايرة وارتفاع الإنتروبيا المطبّعة.",
    ],
    modelVersion: MODEL_CONFIG.modelVersion,
    checkpointHash: MODEL_CONFIG.checkpointHashPlaceholder,
    preprocessingVersion: MODEL_CONFIG.preprocessingVersion,
    isMockData: true,
    scenarioId: "review_required",
    calibrationTemperature: MODEL_CONFIG.calibrationTemperature,
    gradcamTargetLayer: MODEL_CONFIG.gradcamTargetLayer,
  },

  high_entropy: {
    analysisId: "demo-rc-high-ent-003",
    predictedClassIndex: 1,
    predictedClassName: "Mild",
    predictedClassDisplayName: "اعتلال شبكية سكري خفيف",
    logits: [0.95, 1.32, 0.88, -0.35, -0.92],
    rawProbabilities: [0.278, 0.402, 0.259, 0.041, 0.02],
    calibratedProbabilities: [0.268, 0.436, 0.241, 0.037, 0.018],
    calibrationApplied: true,
    confidence: 0.436,
    normalizedEntropy: 0.7428,
    reviewRequired: true,
    reviewReasons: ["HIGH_ENTROPY"],
    confidenceThreshold: MODEL_CONFIG.confidenceThreshold,
    entropyThreshold: MODEL_CONFIG.entropyThreshold,
    gradcamTargetClass: 1,
    originalImageUrl: SYNTHETIC_ASSETS.uncertain.originalUrl,
    gradcamHeatmapUrl: SYNTHETIC_ASSETS.uncertain.gradcamHeatmapUrl,
    gradcamOverlayUrl: SYNTHETIC_ASSETS.uncertain.gradcamOverlayUrl,
    warnings: [
      "تجاوزت الإنتروبيا التنبؤية المطبّعة العتبة التجريبية (0.45) رغم تخطي الثقة لعتبة 0.40.",
    ],
    modelVersion: MODEL_CONFIG.modelVersion,
    checkpointHash: MODEL_CONFIG.checkpointHashPlaceholder,
    preprocessingVersion: MODEL_CONFIG.preprocessingVersion,
    isMockData: true,
    scenarioId: "high_entropy",
    calibrationTemperature: MODEL_CONFIG.calibrationTemperature,
    gradcamTargetLayer: MODEL_CONFIG.gradcamTargetLayer,
  },

  gradcam_unavailable: {
    analysisId: "demo-rc-no-cam-004",
    predictedClassIndex: 3,
    predictedClassName: "Severe",
    predictedClassDisplayName: "اعتلال شبكية سكري شديد",
    logits: [-1.1, -0.25, 0.92, 2.08, 0.64],
    rawProbabilities: [0.024, 0.056, 0.181, 0.579, 0.16],
    calibratedProbabilities: [0.021, 0.05, 0.174, 0.604, 0.151],
    calibrationApplied: true,
    confidence: 0.604,
    normalizedEntropy: 0.6685,
    reviewRequired: true,
    reviewReasons: ["HIGH_ENTROPY", "EXPLANATION_UNAVAILABLE", "HIGH_SEVERITY_CLASS"],
    confidenceThreshold: MODEL_CONFIG.confidenceThreshold,
    entropyThreshold: MODEL_CONFIG.entropyThreshold,
    gradcamTargetClass: 3,
    originalImageUrl: SYNTHETIC_ASSETS.moderate.originalUrl,
    gradcamHeatmapUrl: undefined,
    gradcamOverlayUrl: undefined,
    warnings: [
      "تعذّر توليد خريطة التفسير البصري (Grad-CAM) لهذه العينة؛ يتم عرض مخرجات التصنيف ومقاييس عدم اليقين فقط.",
    ],
    modelVersion: MODEL_CONFIG.modelVersion,
    checkpointHash: MODEL_CONFIG.checkpointHashPlaceholder,
    preprocessingVersion: MODEL_CONFIG.preprocessingVersion,
    isMockData: true,
    scenarioId: "gradcam_unavailable",
    calibrationTemperature: MODEL_CONFIG.calibrationTemperature,
    gradcamTargetLayer: MODEL_CONFIG.gradcamTargetLayer,
  },
};

export function getMockFixtureByScenario(
  scenario: Exclude<MockScenarioId, "api_failure">,
): AnalysisResponse {
  return structuredClone(MOCK_ANALYSIS_FIXTURES[scenario]);
}
