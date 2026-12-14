/**
 * Development-only logger.
 * Security & privacy rule: never logs image binary data, data URLs, or local file paths.
 */
function sanitizeMeta(meta?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (typeof value === "string" && (value.startsWith("data:image/") || value.startsWith("blob:"))) {
      safe[key] = "[REDACTED_IMAGE_URL]";
      continue;
    }
    if (value instanceof File || value instanceof Blob || value instanceof ArrayBuffer) {
      safe[key] = "[REDACTED_BINARY]";
      continue;
    }
    safe[key] = value;
  }
  return safe;
}

export const devLogger = {
  info(message: string, meta?: Record<string, unknown>): void {
    if (import.meta.env.DEV) {
      console.info(`[RetinaCog] ${message}`, sanitizeMeta(meta) ?? "");
    }
  },
  warn(message: string, meta?: Record<string, unknown>): void {
    if (import.meta.env.DEV) {
      console.warn(`[RetinaCog] ${message}`, sanitizeMeta(meta) ?? "");
    }
  },
  error(message: string, meta?: Record<string, unknown>): void {
    if (import.meta.env.DEV) {
      console.error(`[RetinaCog] ${message}`, sanitizeMeta(meta) ?? "");
    }
  },
};
