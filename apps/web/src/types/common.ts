export type ThemeMode = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";

export type ServiceStatus = "mock_ready" | "online" | "degraded" | "offline";

export interface SystemHealthStatus {
  status: ServiceStatus;
  mode: "mock" | "api";
  modelLoaded: boolean;
  modelVersion: string;
  checkedAtIso: string;
  message: string;
}
