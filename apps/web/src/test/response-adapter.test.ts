import { describe, expect, it } from "vitest";
import { adaptAnalysisResponse } from "@/features/analysis/schemas/validation";

describe("adaptAnalysisResponse", () => {
  it("adapts snake_case payloads from future FastAPI responses", () => {
    const adapted = adaptAnalysisResponse({
      analysis_id: "fastapi-123",
      predicted_class_index: 2,
      predicted_class_name: "Moderate",
      raw_probabilities: [0.2, 0.25, 0.4, 0.1, 0.05],
      calibrated_probabilities: [0.18, 0.22, 0.45, 0.1, 0.05],
      calibration_applied: true,
      confidence: 0.45,
      normalized_entropy: 0.71,
      review_required: true,
      review_reasons: ["HIGH_ENTROPY"],
      confidence_threshold: 0.4,
      entropy_threshold: 0.45,
      gradcam_target_class: 2,
      gradcam_overlay_url: "https://api.example/overlay.png",
      warnings: ["domain shift caution"],
      model_version: "effnetb0-v1",
      checkpoint_hash: "abc123def",
      preprocessing_version: "rgb-224-v1",
    });

    expect(adapted.analysisId).toBe("fastapi-123");
    expect(adapted.predictedClassIndex).toBe(2);
    expect(adapted.predictedClassName).toBe("Moderate");
    expect(adapted.predictedClassDisplayName).toContain("متوسط");
    expect(adapted.confidence).toBe(0.45);
    expect(adapted.normalizedEntropy).toBe(0.71);
    expect(adapted.reviewRequired).toBe(true);
    expect(adapted.reviewReasons).toEqual(["HIGH_ENTROPY"]);
    expect(adapted.gradcamOverlayUrl).toBe("https://api.example/overlay.png");
    expect(adapted.checkpointHash).toBe("abc123def");
  });

  it("handles camelCase payloads and safely clamps invalid probability values", () => {
    const adapted = adaptAnalysisResponse({
      analysisId: "camel-001",
      predictedClassIndex: 4,
      rawProbabilities: [0, 0, 0, 0.1, 1.4],
      calibratedProbabilities: [-0.1, 0, 0, 0.2, 0.9],
      confidence: 1.2,
      normalizedEntropy: -0.5,
      reviewRequired: false,
      reviewReasons: [],
    });

    expect(adapted.predictedClassName).toBe("Proliferate_DR");
    expect(adapted.confidence).toBe(1);
    expect(adapted.normalizedEntropy).toBe(0);
    expect(adapted.rawProbabilities[4]).toBe(1);
    expect(adapted.calibratedProbabilities[0]).toBe(0);
  });
});
