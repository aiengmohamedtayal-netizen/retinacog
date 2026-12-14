export type DataMode = "mock" | "api";
export type AnalysisMode = "mock" | "http";

export function resolveAnalysisMode(
  analysisModeEnv: unknown = import.meta.env.VITE_ANALYSIS_MODE,
  legacyDataModeEnv: unknown = import.meta.env.VITE_DATA_MODE,
): AnalysisMode {
  if (analysisModeEnv === "http") return "http";
  if (analysisModeEnv === "mock") return "mock";
  if (legacyDataModeEnv === "api" || legacyDataModeEnv === "http") return "http";
  return "mock";
}

const parsedAnalysisMode: AnalysisMode = resolveAnalysisMode();
const parsedMode: DataMode = parsedAnalysisMode === "http" ? "api" : "mock";

const rawMaxMb = Number(import.meta.env.VITE_MAX_UPLOAD_MB);
const maxUploadMb = Number.isFinite(rawMaxMb) && rawMaxMb > 0 && rawMaxMb <= 50 ? rawMaxMb : 10;

const rawApiBaseUrl =
  typeof import.meta.env.VITE_API_BASE_URL === "string" && import.meta.env.VITE_API_BASE_URL.trim().length > 0
    ? import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, "")
    : "http://localhost:8000";

export const APP_ENV = {
  analysisMode: parsedAnalysisMode,
  dataMode: parsedMode,
  isMockMode: parsedAnalysisMode === "mock",
  apiBaseUrl: rawApiBaseUrl,
  maxUploadMb,
  maxUploadBytes: maxUploadMb * 1024 * 1024,
  allowedExtensions: [".jpg", ".jpeg", ".png"] as const,
  allowedMimeTypes: ["image/jpeg", "image/png"] as const,
  locale: "ar" as const,
  direction: "rtl" as const,
} as const;
