/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ANALYSIS_MODE?: "mock" | "http";
  readonly VITE_DATA_MODE?: "mock" | "api";
  readonly VITE_API_BASE_URL?: string;
  readonly VITE_MAX_UPLOAD_MB?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
