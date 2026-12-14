import type { AnalysisResponse, ReviewUiStatus } from "../types/analysis";
import { formatConfidence, formatEntropy, formatThreshold } from "@/lib/formatters";

export interface MappedReviewReason {
  code: string;
  title: string;
  detail: string;
}

const KNOWN_REASON_MAP: Record<string, { title: string; detail: string }> = {
  LOW_CONFIDENCE: {
    title: "انخفاض الثقة المعايرة عن العتبة التجريبية",
    detail: "قيمة الثقة المعايرة أقل من الحد الأدنى التجريبي المعتمد (0.40)، ما يستدعي مراجعة بشرية متخصصة.",
  },
  HIGH_ENTROPY: {
    title: "ارتفاع الإنتروبيا التنبؤية المطبّعة عن العتبة",
    detail: "توزيع الاحتمالات متشتّت عبر أكثر من فئة وتجاوزت الإنتروبيا المطبّعة الحد المرجعي (0.45).",
  },
  HIGH_SEVERITY_CLASS: {
    title: "التصنيف المتوقّع ضمن الفئات المرتفعة",
    detail: "تنتمي الفئة المقدّرة إلى الدرجات الأعلى ضمن مقياس الفئات الخمس وتستوجب تحققًا بشريًا إضافيًا.",
  },
  EXPLANATION_UNAVAILABLE: {
    title: "تعذّر توليد خريطة التفسير البصري (Grad-CAM)",
    detail: "لم تتوفر طبقة التفسير البصري لهذه العينة، لذا يُفضّل التحقق من الصورة الأصلية بواسطة مختص.",
  },
  LOW_CONFIDENCE_AND_HIGH_ENTROPY: {
    title: "انخفاض الثقة وارتفاع الإنتروبيا معًا",
    detail:
      "لم يبلغ النموذج عتبة الثقة وفي الوقت نفسه تشتتت الاحتمالات بين أكثر من فئة، لذا تُوصى مراجعة بشرية متخصصة.",
  },
  INPUT_COMPATIBILITY_UNVERIFIED: {
    title: "تعذّر التحقق الكامل من ملاءمة المدخل",
    detail: "لا يمكن الجزم بملاءمة خصائص الصورة المدخلة لنطاق التقييم، وتلزم مراجعة بشرية.",
  },
  ANALYSIS_FAILURE: {
    title: "تعذّر إكمال التقييم الآلي بالكامل",
    detail: "واجه مسار التحليل تعذرًا جزئيًا أو كليًا؛ لا يمكن الاعتماد على المخرجات دون تدقيق بشري.",
  },
  DOMAIN_SHIFT_CAUTION: {
    title: "حساسية محتملة لاختلاف نطاق التصوير",
    detail: "قد تختلف خصائص الإضاءة أو الكاميرا عن بيانات التدريب الداخلية، مما يقلل الاعتمادية خارج النطاق.",
  },
};

export function mapReviewReason(reasonCode: string): MappedReviewReason {
  const normalized = reasonCode.trim().toUpperCase();
  const known = KNOWN_REASON_MAP[normalized];
  if (known) {
    return {
      code: normalized,
      title: known.title,
      detail: known.detail,
    };
  }
  return {
    code: reasonCode,
    title: "تفعيل قاعدة المراجعة التجريبية",
    detail: reasonCode,
  };
}

export function deriveReviewUiStatus(result: AnalysisResponse): ReviewUiStatus {
  const hasGradcam = Boolean(result.gradcamOverlayUrl || result.gradcamHeatmapUrl);
  if (result.reviewRequired) {
    return "REVIEW_REQUIRED";
  }
  if (!hasGradcam) {
    return "EXPLANATION_UNAVAILABLE";
  }
  return "NO_REVIEW_FLAG";
}

export function buildUncertaintyExplanation(result: AnalysisResponse): {
  confidenceBelowThreshold: boolean;
  entropyAboveThreshold: boolean;
  summaryText: string;
} {
  const confidenceBelowThreshold = result.confidence < result.confidenceThreshold;
  const entropyAboveThreshold = result.normalizedEntropy > result.entropyThreshold;

  if (confidenceBelowThreshold && entropyAboveThreshold) {
    return {
      confidenceBelowThreshold,
      entropyAboveThreshold,
      summaryText: `تم تفعيل المراجعة البشرية لأن الثقة المعايرة (${formatConfidence(result.confidence)}) أقل من العتبة (${formatThreshold(result.confidenceThreshold)}) كما أن الإنتروبيا المطبّعة (${formatEntropy(result.normalizedEntropy)}) تتجاوز العتبة (${formatThreshold(result.entropyThreshold)}).`,
    };
  }

  if (confidenceBelowThreshold) {
    return {
      confidenceBelowThreshold,
      entropyAboveThreshold,
      summaryText: `تم تفعيل المراجعة البشرية لأن الثقة المعايرة (${formatConfidence(result.confidence)}) تقل عن العتبة التجريبية (${formatThreshold(result.confidenceThreshold)}).`,
    };
  }

  if (entropyAboveThreshold) {
    return {
      confidenceBelowThreshold,
      entropyAboveThreshold,
      summaryText: `تم تفعيل المراجعة البشرية لأن الإنتروبيا المطبّعة (${formatEntropy(result.normalizedEntropy)}) أعلى من العتبة التجريبية (${formatThreshold(result.entropyThreshold)})، ما يشير إلى تشتّت في توزيع الاحتمالات.`,
    };
  }

  return {
    confidenceBelowThreshold,
    entropyAboveThreshold,
    summaryText: `لم تُفعّل قاعدة المراجعة التجريبية لأن الثقة المعايرة (${formatConfidence(result.confidence)}) أعلى من العتبة (${formatThreshold(result.confidenceThreshold)}) والإنتروبيا المطبّعة (${formatEntropy(result.normalizedEntropy)}) ضمن الحد (${formatThreshold(result.entropyThreshold)}). ومع ذلك تبقى النتيجة تجريبية وأكاديمية فقط.`,
  };
}
