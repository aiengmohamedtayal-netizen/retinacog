export interface DrClassDefinition {
  index: 0 | 1 | 2 | 3 | 4;
  code: "No_DR" | "Mild" | "Moderate" | "Severe" | "Proliferate_DR";
  arabicLabel: string;
  shortArabicLabel: string;
  academicSummary: string;
}

export const DR_CLASSES: readonly DrClassDefinition[] = [
  {
    index: 0,
    code: "No_DR",
    arabicLabel: "لا توجد مؤشرات ظاهرة لاعتلال الشبكية السكري",
    shortArabicLabel: "بدون اعتلال ظاهر",
    academicSummary: "الفئة المرجعية في مجموعات البيانات عندما لا تُسجَّل علامات اعتلال شبكية سكري ضمن التصنيف القياسي.",
  },
  {
    index: 1,
    code: "Mild",
    arabicLabel: "اعتلال شبكية سكري خفيف",
    shortArabicLabel: "درجة خفيفة",
    academicSummary: "الدرجة الأولى من الطيف التصنيفي؛ تمثل مؤشرات أولية دقيقة يصعب أحيانًا تمييزها مع تباين التصوير.",
  },
  {
    index: 2,
    code: "Moderate",
    arabicLabel: "اعتلال شبكية سكري متوسط",
    shortArabicLabel: "درجة متوسطة",
    academicSummary: "الدرجة المتوسطة؛ أظهرت تحليلات المرحلة الرابعة حساسية مرتفعة للانزياح المجالي تجاه فئة No_DR في الاختبار الخارجي.",
  },
  {
    index: 3,
    code: "Severe",
    arabicLabel: "اعتلال شبكية سكري شديد",
    shortArabicLabel: "درجة شديدة",
    academicSummary: "درجة متقدمة غير تكاثرية ضمن مقياس الفئات الخمس وتتطلب عادةً مراجعة بشرية متخصصة عند أي اشتباه.",
  },
  {
    index: 4,
    code: "Proliferate_DR",
    arabicLabel: "اعتلال شبكية سكري تكاثري",
    shortArabicLabel: "درجة تكاثرية",
    academicSummary: "أعلى فئة في سلم التصنيف الخماسي؛ الفئات المتقدمة نادرة نسبيًا في بيانات التدريب وتزيد فيها أهمية قياس عدم اليقين.",
  },
] as const;

/**
 * Verified Phase 04/06 central model & policy configuration.
 */
export const MODEL_CONFIG = {
  productName: "RetinaCog",
  courseCode: "AI315",
  courseTitle: "AI315 — Computational Cognitive Science",
  architecture: "EfficientNet-B0",
  modelVersion: "retinacog-effnetb0-stageB-e19",
  preprocessingVersion: "fundus-rgb-224-v1",
  inputSpec: "RGB 224×224",
  classCount: 5,
  trainingApproach: "Transfer Learning + Fine-Tuning",
  bestStage: "Stage B",
  bestEpoch: 19,
  bestValidationMacroF1: 0.5725,
  internalTestAccuracy: 0.7678,
  internalTestCorrect: 400,
  internalTestTotal: 521,
  internalTestFraction: "400/521",
  internalEvaluationPrecision: "float32",
  calibrationMethod: "Temperature Scaling",
  calibrationTemperature: 0.9135,
  confidenceThreshold: 0.4,
  entropyThreshold: 0.45,
  gradcamTargetLayer: "features[-1]",
  externalIdridAccuracyApprox: 0.45,
  externalDatasetName: "IDRiD",
  knownLimitation: "Domain Shift",
  externalModerateConfusion: {
    confusedAsNoDr: 98,
    totalModerate: 168,
    phaseLabel: "Phase 04",
  },
  isAcademicOnly: true,
  isClinicallyValidated: false,
  checkpointHashPlaceholder: "pending-api-contract (sha256)",
} as const;
