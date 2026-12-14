export type DataMode = "mock" | "api";

const rawMode = import.meta.env.VITE_DATA_MODE;
const parsedMode: DataMode = rawMode === "api" ? "api" : "mock";

const rawMaxMb = Number(import.meta.env.VITE_MAX_UPLOAD_MB);
const maxUploadMb = Number.isFinite(rawMaxMb) && rawMaxMb > 0 && rawMaxMb <= 50 ? rawMaxMb : 10;

const rawApiBaseUrl =
  typeof import.meta.env.VITE_API_BASE_URL === "string" && import.meta.env.VITE_API_BASE_URL.trim().length > 0
    ? import.meta.env.VITE_API_BASE_URL.trim().replace(/\/+$/, "")
    : "http://127.0.0.1:8000";

export const APP_ENV = {
  dataMode: parsedMode,
  isMockMode: parsedMode === "mock",
  apiBaseUrl: rawApiBaseUrl,
  maxUploadMb,
  maxUploadBytes: maxUploadMb * 1024 * 1024,
  allowedExtensions: [".jpg", ".jpeg", ".png"] as const,
  allowedMimeTypes: ["image/jpeg", "image/png"] as const,
  locale: "ar" as const,
  direction: "rtl" as const,
} as const;
