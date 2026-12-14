import { useQuery } from "@tanstack/react-query";
import { modelInfoQueryOptions } from "@/features/analysis/api/analysis-queries";

export function useModelInfo() {
  return useQuery(modelInfoQueryOptions());
}
