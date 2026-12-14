import { describe, expect, it } from "vitest";
import { MOCK_ANALYSIS_FIXTURES } from "@/features/analysis/fixtures/mock-scenarios";
import { formatClassLabel, getClassByCode, getClassByIndex } from "@/features/analysis/utils/class-labels";
import {
  buildUncertaintyExplanation,
  deriveReviewUiStatus,
  mapReviewReason,
} from "@/features/analysis/utils/review-policy";
import {
  formatConfidence,
  formatEntropy,
  formatFileSize,
  formatProbabilityPercent,
  formatThreshold,
  sanitizeFileName,
} from "@/lib/formatters";

describe("Class label formatting", () => {
  it("maps indices 0..4 to exact DR class names", () => {
    expect(getClassByIndex(0).code).toBe("No_DR");
    expect(getClassByIndex(1).code).toBe("Mild");
    expect(getClassByIndex(2).code).toBe("Moderate");
    expect(getClassByIndex(3).code).toBe("Severe");
    expect(getClassByIndex(4).code).toBe("Proliferate_DR");
  });

  it("looks up classes case-insensitively by code and falls back safely on invalid index", () => {
    expect(getClassByCode("proliferate_dr")?.index).toBe(4);
    expect(getClassByIndex(99).code).toBe("No_DR");
    expect(formatClassLabel(2).combinedAccessibleLabel).toContain("Moderate");
  });
});

describe("Metric formatters (Latin digits)", () => {
  it("formats probabilities and confidence with Latin digits and clamping", () => {
    expect(formatProbabilityPercent(0.874)).toBe("87.4%");
    expect(formatConfidence(0.362)).toBe("36.2%");
    expect(formatProbabilityPercent(1.5)).toBe("100.0%");
    expect(formatProbabilityPercent(-0.2)).toBe("0.0%");
  });

  it("formats normalized entropy to 4 Latin decimals and thresholds to 2 decimals", () => {
    expect(formatEntropy(0.2964)).toBe("0.2964");
    expect(formatEntropy(0.88921)).toBe("0.8892");
    expect(formatThreshold(0.4)).toBe("0.40");
    expect(formatThreshold(0.45)).toBe("0.45");
  });

  it("formats file sizes and strips local paths from filenames", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2.00 KB");
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe("2.50 MB");
    expect(sanitizeFileName("C:\\Users\\demo\\fundus_01.png")).toBe("fundus_01.png");
    expect(sanitizeFileName("/tmp/private/scan.jpg")).toBe("scan.jpg");
  });
});

describe("Review policy and reason mapping", () => {
  it("maps known review reason codes to clear Arabic descriptions", () => {
    const lowConf = mapReviewReason("LOW_CONFIDENCE");
    expect(lowConf.code).toBe("LOW_CONFIDENCE");
    expect(lowConf.title).toContain("الثقة");

    const highEnt = mapReviewReason("HIGH_ENTROPY");
    expect(highEnt.title).toContain("الإنتروبيا");

    const custom = mapReviewReason("CUSTOM_RULE");
    expect(custom.detail).toBe("CUSTOM_RULE");
  });

  it("derives correct ReviewUiStatus and avoids claiming safety for non-reviewed results", () => {
    expect(deriveReviewUiStatus(MOCK_ANALYSIS_FIXTURES.high_confidence)).toBe("NO_REVIEW_FLAG");
    expect(deriveReviewUiStatus(MOCK_ANALYSIS_FIXTURES.review_required)).toBe("REVIEW_REQUIRED");

    const highConfExplanation = buildUncertaintyExplanation(MOCK_ANALYSIS_FIXTURES.high_confidence);
    expect(highConfExplanation.summaryText).toContain("لم تُفعّل قاعدة المراجعة التجريبية");
    expect(highConfExplanation.summaryText).not.toContain("النتيجة آمنة");

    const reviewExplanation = buildUncertaintyExplanation(MOCK_ANALYSIS_FIXTURES.review_required);
    expect(reviewExplanation.confidenceBelowThreshold).toBe(true);
    expect(reviewExplanation.entropyAboveThreshold).toBe(true);
  });
});
