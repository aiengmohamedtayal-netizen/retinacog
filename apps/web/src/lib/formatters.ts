const latinPercentFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const latinDecimalFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

const latinShortDecimalFormatter = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

/**
 * Formats a [0, 1] probability as a Latin-digit percentage string (e.g. "78.4%").
 */
export function formatProbabilityPercent(value: number): string {
  const safe = clampUnit(value);
  return `${latinPercentFormatter.format(safe * 100)}%`;
}

/**
 * Formats confidence in [0, 1] as percentage with Latin digits (e.g. "78.4%").
 */
export function formatConfidence(value: number): string {
  return formatProbabilityPercent(value);
}

/**
 * Formats confidence or threshold as a 2-decimal Latin score (e.g. "0.40").
 */
export function formatThreshold(value: number): string {
  if (!Number.isFinite(value)) return "0.00";
  return latinShortDecimalFormatter.format(value);
}

/**
 * Formats normalized predictive entropy in [0, 1] to 4 decimal Latin digits (e.g. "0.2840").
 */
export function formatEntropy(value: number): string {
  const safe = clampUnit(value);
  return latinDecimalFormatter.format(safe);
}

/**
 * Formats a metric score (e.g. Macro F1 or calibration temperature) using 4 Latin decimal digits.
 */
export function formatMetricFourDecimals(value: number): string {
  if (!Number.isFinite(value)) return "0.0000";
  return latinDecimalFormatter.format(value);
}

/**
 * Formats file size in bytes using Latin digits and clear units (B, KB, MB).
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${latinShortDecimalFormatter.format(bytes / 1024)} KB`;
  return `${latinShortDecimalFormatter.format(bytes / (1024 * 1024))} MB`;
}

/**
 * Sanitizes a filename so local directory paths are never exposed in UI text.
 */
export function sanitizeFileName(rawName: string): string {
  const normalized = rawName.replace(/\\/g, "/");
  const base = normalized.split("/").pop() ?? "retinal-image";
  return base.trim() || "retinal-image";
}
