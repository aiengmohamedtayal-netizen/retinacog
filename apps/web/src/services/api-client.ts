import { APP_ENV } from "@/config/env";

const BACKEND_ERROR_MESSAGES: Record<string, string> = {
  EMPTY_FILE: "الملف المختار فارغ ولا يحتوي على بيانات صورة صالحة.",
  UNSUPPORTED_MEDIA_TYPE: "نوع الملف غير مدعوم في الخادم. الصيغ المقبولة هي JPG وJPEG وPNG فقط.",
  FILE_TOO_LARGE: "يتجاوز حجم الصورة الحد الأقصى المسموح به في الخادم.",
  INVALID_IMAGE: "تعذّرت قراءة ملف الصورة. يُرجى التأكد من أن الملف صورة صالحة غير تالفة.",
  INVALID_TARGET_CLASS: "فئة هدف Grad-CAM المطلوبة غير صالحة.",
  MODEL_NOT_READY: "النموذج المرجعي غير جاهز للاستدلال حاليًا. يُرجى المحاولة بعد قليل.",
  SERVICE_UNAVAILABLE: "خدمة الاستدلال غير متاحة مؤقتًا.",
  MODEL_INFERENCE_FAILED: "تعذّر تنفيذ الاستدلال داخل الخادم لهذه العينة.",
  EXPLANATION_FAILED: "تعذّر توليد خريطة التفسير البصري (Grad-CAM) لهذه العينة.",
  INTERNAL_ERROR: "حدث خطأ داخلي في الخادم. يُرجى إعادة المحاولة لاحقًا.",
};

export function mapBackendErrorMessage(code: string, fallbackMessage?: string): string {
  const mapped = BACKEND_ERROR_MESSAGES[code];
  if (mapped) {
    return mapped;
  }
  if (fallbackMessage && /[\u0600-\u06FF]/.test(fallbackMessage)) {
    return fallbackMessage;
  }
  return "تعذّر إكمال الطلب من واجهة البرمجة الخلفية. يُرجى المحاولة لاحقًا.";
}

export class ApiClientError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly recoverable: boolean;
  readonly requestId?: string;

  constructor(
    message: string,
    options: { statusCode: number; code: string; recoverable?: boolean; requestId?: string },
  ) {
    super(message);
    this.name = "ApiClientError";
    this.statusCode = options.statusCode;
    this.code = options.code;
    this.recoverable = options.recoverable ?? true;
    this.requestId = options.requestId;
  }
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: BodyInit | Record<string, unknown>;
  timeoutMs?: number;
}

/**
 * Lightweight typed HTTP client for the RetinaCog FastAPI backend.
 * Endpoints:
 * - GET  /health
 * - GET  /ready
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
    let timedOut = false;

    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs);

    const externalSignal = options.signal;
    const onExternalAbort = () => {
      controller.abort();
    };
    if (externalSignal) {
      if (externalSignal.aborted) {
        controller.abort();
      } else {
        externalSignal.addEventListener("abort", onExternalAbort, { once: true });
      }
    }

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
        signal: controller.signal,
      });

      if (!response.ok) {
        let code = `HTTP_${response.status}`;
        let serverMessage: string | undefined;
        let requestId: string | undefined;

        try {
          const parsed = (await response.json()) as {
            error?: { code?: unknown; message?: unknown; requestId?: unknown };
          };
          if (parsed && typeof parsed === "object" && parsed.error && typeof parsed.error === "object") {
            if (typeof parsed.error.code === "string" && parsed.error.code.length > 0) {
              code = parsed.error.code;
            }
            if (typeof parsed.error.message === "string") {
              serverMessage = parsed.error.message;
            }
            if (typeof parsed.error.requestId === "string") {
              requestId = parsed.error.requestId;
            }
          }
        } catch {
          // Ignore non-JSON error bodies cleanly without exposing internals
        }

        throw new ApiClientError(mapBackendErrorMessage(code, serverMessage), {
          statusCode: response.status,
          code,
          recoverable: response.status >= 500 || response.status === 429 || response.status === 400 || response.status === 413 || response.status === 415,
          requestId,
        });
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof ApiClientError) {
        throw error;
      }
      if (error instanceof DOMException && error.name === "AbortError") {
        if (timedOut) {
          throw new ApiClientError("انتهت مهلة الاتصال بالخادم قبل استلام نتيجة التحليل.", {
            statusCode: 408,
            code: "REQUEST_TIMEOUT",
            recoverable: true,
          });
        }
        throw new ApiClientError("تم إلغاء طلب التحليل قبل اكتماله.", {
          statusCode: 499,
          code: "REQUEST_ABORTED",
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
      if (externalSignal) {
        externalSignal.removeEventListener("abort", onExternalAbort);
      }
    }
  }
}

export const apiClient = new ApiClient();
