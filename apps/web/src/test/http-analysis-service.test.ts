import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveAnalysisMode } from "@/config/env";
import { ApiClient, ApiClientError } from "@/services/api-client";
import {
  HttpAnalysisService,
  validateHttpAnalysisPayload,
} from "@/services/http-analysis-service";

describe("resolveAnalysisMode", () => {
  it("prioritizes VITE_ANALYSIS_MODE=http|mock and supports legacy VITE_DATA_MODE", () => {
    expect(resolveAnalysisMode("http", undefined)).toBe("http");
    expect(resolveAnalysisMode("mock", "api")).toBe("mock");
    expect(resolveAnalysisMode(undefined, "api")).toBe("http");
    expect(resolveAnalysisMode(undefined, undefined)).toBe("mock");
  });
});

describe("ApiClient & HttpAnalysisService", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it("maps FastAPI structured error codes to Arabic messages without retrying POST", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          error: {
            code: "FILE_TOO_LARGE",
            message: "حجم الصورة يتجاوز الحد المسموح به",
            requestId: "req-413",
            details: { maxUploadMb: 10 },
          },
        }),
        { status: 413, headers: { "Content-Type": "application/json" } },
      ),
    );
    globalThis.fetch = fetchMock as typeof fetch;

    const service = new HttpAnalysisService(new ApiClient("http://localhost:8000"));
    const file = new File([new Uint8Array([1, 2, 3])], "fundus.jpg", { type: "image/jpeg" });

    let caught: unknown;
    try {
      await service.analyzeImage({ file });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(ApiClientError);
    expect((caught as ApiClientError).code).toBe("FILE_TOO_LARGE");
    expect((caught as ApiClientError).statusCode).toBe(413);
    expect((caught as ApiClientError).requestId).toBe("req-413");
    expect((caught as ApiClientError).message).toContain("يتجاوز حجم الصورة");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reports degraded status when /health is ok but /ready returns 503", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "ok", service: "retinacog-api", version: "0.6.0" }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "not_ready", ready: false }), { status: 503 }),
      );
    globalThis.fetch = fetchMock as typeof fetch;

    const service = new HttpAnalysisService(new ApiClient("http://localhost:8000"));
    const health = await service.getHealth();
    expect(health.status).toBe("degraded");
    expect(health.modelLoaded).toBe(false);
  });

  it("validates FastAPI response payloads at runtime and marks isMockData=false", async () => {
    const payload = {
      analysisId: "rc-999",
      predictedClassIndex: 2,
      predictedClassName: "Moderate",
      predictedClassDisplayName: "اعتلال شبكية سكري متوسط",
      logits: [0.1, 0.2, 1.4, -0.3, -0.5],
      rawProbabilities: [0.1, 0.15, 0.55, 0.1, 0.1],
      calibratedProbabilities: [0.09, 0.14, 0.59, 0.09, 0.09],
      calibrationApplied: true,
      confidence: 0.59,
      normalizedEntropy: 0.72,
      reviewRequired: true,
      reviewReasons: ["HIGH_ENTROPY"],
      confidenceThreshold: 0.4,
      entropyThreshold: 0.45,
      gradcamTargetClass: 2,
      explanationAvailable: false,
      warnings: ["domain shift"],
      modelVersion: "retinacog-efficientnet-b0-stageB-ep19",
      checkpointHash: "fb31649387dcaf56cad9d8a9f007febcc786e24a299d8714fd3e78ae680cce0a",
      preprocessingVersion: "phase02-eval-v1",
      processingTimeMs: 420.5,
    };

    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    globalThis.fetch = fetchMock as typeof fetch;

    const service = new HttpAnalysisService(new ApiClient("http://localhost:8000"));
    const file = new File([new Uint8Array([1, 2, 3])], "fundus.png", { type: "image/png" });
    const result = await service.analyzeImage({ file, localPreviewUrl: "blob:preview" });

    expect(result.isMockData).toBe(false);
    expect(result.explanationAvailable).toBe(false);
    expect(result.originalImageUrl).toBe("blob:preview");
    expect(result.predictedClassName).toBe("Moderate");
    expect(result.reviewRequired).toBe(true);
  });

  it("rejects malformed probability arrays from an untrusted API response", () => {
    expect(() =>
      validateHttpAnalysisPayload({
        predictedClassIndex: 0,
        calibratedProbabilities: [0.5, 0.5],
        confidence: 0.5,
        normalizedEntropy: 0.5,
      }),
    ).toThrowError(ApiClientError);
  });

  it("supports caller AbortSignal cancellation", async () => {
    const controller = new AbortController();
    controller.abort();

    const client = new ApiClient("http://localhost:8000");
    await expect(client.request("/api/v1/model", { signal: controller.signal })).rejects.toMatchObject({
      code: "REQUEST_ABORTED",
    });
  });
});
