import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { ApiClientError } from "@/services/api-client";
import { getAnalysisService } from "@/services/analysis-service";
import type {
  AnalysisResponse,
  AnalysisStage,
  AnalyzeRequestPayload,
} from "../types/analysis";

export function useRunAnalysis() {
  const [stage, setStage] = useState<AnalysisStage>("idle");

  const mutation = useMutation<AnalysisResponse, Error, Omit<AnalyzeRequestPayload, "onStageChange">>({
    retry: false,
    mutationFn: async (payload) => {
      setStage("uploading");
      return getAnalysisService().analyzeImage({
        ...payload,
        onStageChange: (nextStage) => {
          setStage(nextStage);
        },
      });
    },
    onSuccess: (data) => {
      setStage("success");
      const prefix = data.isMockData ? "اكتمل التحليل التجريبي" : "اكتمل التحليل";
      if (data.reviewRequired) {
        toast.warning(`${prefix} — يُنصح بمراجعة بشرية`, {
          description: "تم تفعيل قاعدة المراجعة بناءً على عتبات الثقة أو الإنتروبيا.",
        });
      } else {
        toast.success(`${prefix} بنجاح`, {
          description: "لم تُفعّل قاعدة المراجعة التجريبية؛ تبقى النتيجة أكاديمية فقط.",
        });
      }
    },
    onError: (err) => {
      setStage("error");
      const message =
        err instanceof ApiClientError
          ? err.message
          : "حدث خطأ غير متوقع أثناء تنفيذ التحليل. يُرجى المحاولة مجددًا.";
      toast.error("تعذّر إكمال التحليل", { description: message });
    },
  });

  const resetAnalysis = () => {
    setStage("idle");
    mutation.reset();
  };

  return {
    stage,
    result: mutation.data ?? null,
    error: mutation.error ?? null,
    isPending: mutation.isPending,
    runAnalysis: mutation.mutate,
    runAnalysisAsync: mutation.mutateAsync,
    resetAnalysis,
  };
}
