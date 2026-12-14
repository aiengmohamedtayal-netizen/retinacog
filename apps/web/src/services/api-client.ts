import { APP_ENV } from "@/config/env";

export class ApiClientError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly recoverable: boolean;

  constructor(message: string, options: { statusCode: number; code: string; recoverable?: boolean }) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.recoverable = options.recoverable ?? true;
  }
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: BodyInit | Record<string, unknown>;
  timeoutMs?: number;
}

/**
 * Lightweight typed HTTP client prepared for future FastAPI integration.
 * Endpoints:
 * - GET  /health
 * - GET  /api/v1/model
 * - POST /api/v1/analyze
 */
export class ApiClient {
  private readonly baseUrl: string;

  constructor(baseUrl: string = APP_ENV.apiBaseUrl) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const controller = new AbortController();
    const timeoutMs = options.timeoutMs ?? 20_000;
    const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const headers = new Headers(options.headers);
      let body: BodyInit | undefined;

      if (options.body instanceof FormData || typeof options.body === "string") {
        body = options.body;
      } else if (options.body !== undefined) {
        headers.set("Content-Type", "application/json");
        body = JSON.stringify(options.body);
      }

      const response = await fetch(`${this.baseUrl}${path}`, {
        ...options,
        headers,
        body,
        signal: options.signal ?? controller.signal,
      });

      if (!response.ok) {
        throw new ApiClientError(
          "تعذّر إكمال الطلب من واجهة البرمجة الخلفية. يُرجى المحاولة لاحقًا.",
          {
            statusCode: response.status,
            code: `HTTP_${response.status}`,
            recoverable: response.status >= 500 || response.status === 429,
          },
        );
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof ApiClientError) {
        throw error;
      }
      if (error instanceof DOMException && error.name === "AbortError") {
        throw new ApiClientError("انتهت مهلة الاتصال بالخادم قبل استلام نتيجة التحليل.", {
          statusCode: 408,
          code: "REQUEST_TIMEOUT",
          recoverable: true,
        });
      }
      throw new ApiClientError(
        "تعذّر الاتصال بخدمة التحليل الخلفية. تحقق من توفر الخادم أو أعد المحاولة.",
        {
          statusCode: 503,
          code: "NETWORK_UNAVAILABLE",
          recoverable: true,
        },
      );
    } finally {
      window.clearTimeout(timeoutId);
    }
  }
}

export const apiClient = new ApiClient();
