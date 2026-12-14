import { queryOptions } from "@tanstack/react-query";
import type { MockScenarioId } from "../types/analysis";
import { getAnalysisService } from "@/services/analysis-service";

export const analysisQueryKeys = {
  all: ["analysis"] as const,
  health: () => ["system", "health"] as const,
  modelInfo: () => ["model", "info"] as const,
  demo: (scenario: Exclude<MockScenarioId, "api_failure">) =>
    ["analysis", "demo", scenario] as const,
};

export function demoAnalysisQueryOptions(scenario: Exclude<MockScenarioId, "api_failure">) {
  return queryOptions({
    queryKey: analysisQueryKeys.demo(scenario),
    queryFn: () => getAnalysisService().getDemoResult(scenario),
    staleTime: 60_000,
  });
}

export function modelInfoQueryOptions() {
  return queryOptions({
    queryKey: analysisQueryKeys.modelInfo(),
    queryFn: () => getAnalysisService().getModelInfo(),
    staleTime: 300_000,
  });
}

export function systemHealthQueryOptions() {
  return queryOptions({
    queryKey: analysisQueryKeys.health(),
    queryFn: () => getAnalysisService().getHealth(),
    staleTime: 60_000,
    retry: 1,
  });
}
