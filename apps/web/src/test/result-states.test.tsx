import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ErrorState } from "@/components/feedback/ErrorState";
import { ReviewStatusBanner } from "@/components/feedback/ReviewStatusBanner";
import { AnalysisResultWorkspace } from "@/features/analysis/components/AnalysisResultWorkspace";
import { MOCK_ANALYSIS_FIXTURES } from "@/features/analysis/fixtures/mock-scenarios";

describe("Result states, review banners, demo badge, and error recovery", () => {
  it("renders demo mode badge and exact Grad-CAM disclaimer on high confidence result without claiming safety", () => {
    render(<AnalysisResultWorkspace result={MOCK_ANALYSIS_FIXTURES.high_confidence} />);

    expect(screen.getAllByText("بيانات تجريبية للواجهة").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/لم تُفعّل قاعدة المراجعة التجريبية/).length).toBeGreaterThan(0);
    expect(screen.queryByText("النتيجة آمنة")).not.toBeInTheDocument();
    expect(
      screen.getByText(/المناطق التي أثرت في قرار النموذج، ولا تمثل تحديدًا مؤكدًا للآفات/),
    ).toBeInTheDocument();
  });

  it("displays every mapped review reason for REVIEW_REQUIRED status", () => {
    render(
      <ReviewStatusBanner
        status="REVIEW_REQUIRED"
        reviewReasons={["LOW_CONFIDENCE", "HIGH_ENTROPY"]}
      />,
    );

    expect(screen.getByText("REVIEW_REQUIRED")).toBeInTheDocument();
    expect(screen.getByText("LOW_CONFIDENCE")).toBeInTheDocument();
    expect(screen.getByText("HIGH_ENTROPY")).toBeInTheDocument();
    expect(screen.getByText(/انخفاض الثقة المعايرة/)).toBeInTheDocument();
  });

  it("handles Grad-CAM unavailable gracefully while keeping prediction visible", () => {
    render(<AnalysisResultWorkspace result={MOCK_ANALYSIS_FIXTURES.gradcam_unavailable} />);

    expect(screen.getByText("اعتلال شبكية سكري شديد")).toBeInTheDocument();
    expect(screen.getByText(/خريطة Grad-CAM غير متوفرة لهذه العينة/)).toBeInTheDocument();
  });

  it("renders recoverable ErrorState with retry and replace actions", () => {
    const onRetry = vi.fn();
    const onReplace = vi.fn();

    render(
      <ErrorState
        title="تعذّر إكمال التحليل"
        description="فشل الاتصال المؤقت بالخدمة."
        errorCode="NETWORK_UNAVAILABLE"
        onRetry={onRetry}
        onReplaceImage={onReplace}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "إعادة المحاولة" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "اختيار صورة أخرى" })).toBeInTheDocument();
  });
});
