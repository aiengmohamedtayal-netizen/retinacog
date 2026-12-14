import { APP_ENV } from "@/config/env";
import type {
  AnalysisResponse,
  AnalyzeRequestPayload,
  MockScenarioId,
  ModelInfoResponse,
} from "@/features/analysis/types/analysis";
import type { SystemHealthStatus } from "@/types/common";
import { HttpAnalysisService } from "./http-analysis-service";
import { MockAnalysisService } from "./mock-analysis-service";

export interface AnalysisService {
  readonly mode: "mock" | "api";
  getHealth(): Promise<SystemHealthStatus>;
  getModelInfo(): Promise<ModelInfoResponse>;
  getDemoResult(scenario: Exclude<MockScenarioId, "api_failure">): Promise<AnalysisResponse>;
  analyzeImage(payload: AnalyzeRequestPayload): Promise<AnalysisResponse>;
}

let activeService: AnalysisService =
  APP_ENV.dataMode === "api" ? new HttpAnalysisService() : new MockAnalysisService();

export function getAnalysisService(): AnalysisService {
  return activeService;
}

/**
 * Allows injecting a custom AnalysisService (e.g. fast mock in tests or HttpAnalysisService).
 */
export function setAnalysisService(service: AnalysisService): void {
  activeService = service;
}
