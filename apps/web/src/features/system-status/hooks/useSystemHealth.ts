import { useQuery } from "@tanstack/react-query";
import { systemHealthQueryOptions } from "@/features/analysis/api/analysis-queries";

export function useSystemHealth() {
  return useQuery(systemHealthQueryOptions());
}
