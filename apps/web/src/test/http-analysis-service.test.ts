import { afterEach, describe, expect, it, vi } from "vitest";
import { resolveAnalysisMode } from "@/config/env";
import { ApiClient, ApiClientError } from "@/services/api-client";
import {
  HttpAnalysisService,
  validateHttpAnalysisPayload,
} from "@/services/http-analysis-service";

describe("resolveAnalysisMode", () => {
  it("prioritizes VITE_ANALYSIS_MODE=http|mock and supports legacy VITE_DATA_MODE", () => {
    // Passing undefined triggers the parameter defaults, which read
    // import.meta.env. Stub those to "absent" so this test verifies the
    // priority logic itself instead of assuming ambient env values.
    // Restored by vi.unstubAllEnvs() in the shared test setup.
    vi.stubEnv("VITE_ANALYSIS_MODE", "");
    vi.stubEnv("VITE_DATA_MODE", "");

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

  it("cancels caller-aborted requests without surfacing an API failure", async () => {
    // Behavior-faithful fetch stub: like the Fetch spec, the request stays in
    // flight until the signal passed to fetch aborts, then rejects with that
    // signal's abort reason. The real fetch is intentionally not used here:
    // in this jsdom environment it belongs to a different realm (Node/undici)
    // than the AbortSignal, a combination that cannot occur in a browser, so
    // asserting on its error type would test the environment, not the client.
    const signalsSeenByFetch: AbortSignal[] = [];
    const fetchMock = vi.fn((_input: RequestInfo | URL, init?: RequestInit) => {
      const signal = init?.signal as AbortSignal;
      signalsSeenByFetch.push(signal);
      if (signal.aborted) {
        return Promise.reject(signal.reason);
      }
      return new Promise<Response>((_resolve, reject) => {
        signal.addEventListener("abort", () => reject(signal.reason), { once: true });
      });
    });
    globalThis.fetch = fetchMock as typeof fetch;

    const client = new ApiClient("http://localhost:8000");

    // In-flight cancellation: abort after the request has started.
    const controller = new AbortController();
    const removeListenerSpy = vi.spyOn(controller.signal, "removeEventListener");
    let result: unknown;
    const request = client
      .request("/api/v1/model", { signal: controller.signal })
      .then((value) => {
        result = value;
      });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(signalsSeenByFetch[0]?.aborted).toBe(false);

    controller.abort();
    expect(controller.signal.aborted).toBe(true);

    const rejection: unknown = await request.catch((error: unknown) => error);

    // Cancellation is reported as cancellation, not as a normal API failure,
    // and no result is produced for the cancelled request.
    expect(rejection).toBeInstanceOf(ApiClientError);
    expect((rejection as ApiClientError).code).toBe("REQUEST_ABORTED");
    expect((rejection as ApiClientError).code).not.toBe("NETWORK_UNAVAILABLE");
    expect(result).toBeUndefined();
    // The signal handed to fetch was actually aborted: the underlying request
    // was cancelled, not merely abandoned by the caller.
    expect(signalsSeenByFetch[0]?.aborted).toBe(true);
    // The client detached its abort listener after settling (no leak) and did
    // not retry the cancelled request.
    expect(removeListenerSpy).toHaveBeenCalledWith("abort", expect.any(Function));
    expect(fetchMock).toHaveBeenCalledTimes(1);

    // Pre-aborted signal: same cancellation behavior, still no result.
    const preAborted = new AbortController();
    preAborted.abort();
    let preAbortedResult: unknown;
    const preAbortedRejection: unknown = await client
      .request("/api/v1/model", { signal: preAborted.signal })
      .then((value) => {
        preAbortedResult = value;
        return undefined;
      })
      .catch((error: unknown) => error);

    expect(preAbortedRejection).toBeInstanceOf(ApiClientError);
    expect((preAbortedRejection as ApiClientError).code).toBe("REQUEST_ABORTED");
    expect(preAbortedResult).toBeUndefined();
    expect(signalsSeenByFetch[1]?.aborted).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
