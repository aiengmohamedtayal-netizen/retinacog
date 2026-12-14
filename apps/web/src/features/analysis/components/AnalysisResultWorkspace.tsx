import type { RefObject } from "react";
import { AcademicDisclaimerBanner } from "@/components/common/AcademicDisclaimerBanner";
import { InlineWarning } from "@/components/feedback/InlineWarning";
import { ReviewStatusBanner } from "@/components/feedback/ReviewStatusBanner";
import type { AnalysisResponse } from "@/features/analysis/types/analysis";
import { deriveReviewUiStatus } from "@/features/analysis/utils/review-policy";
import { GradCamComparisonViewer } from "@/features/explainability/components/GradCamComparisonViewer";
import { ProbabilityDistributionChart } from "./ProbabilityDistributionChart";
import { ResultSummaryHeader } from "./ResultSummaryHeader";
import { TechnicalDetailsAccordion } from "./TechnicalDetailsAccordion";
import { UncertaintyPanel } from "./UncertaintyPanel";

export interface AnalysisResultWorkspaceProps {
  result: AnalysisResponse;
  headingRef?: RefObject<HTMLDivElement | null>;
}

export function AnalysisResultWorkspace({ result, headingRef }: AnalysisResultWorkspaceProps) {
  const uiStatus = deriveReviewUiStatus(result);

  return (
    <section
      aria-label="مساحة عرض نتيجة التحليل"
      aria-live="polite"
      className="space-y-5"
    >
      <div ref={headingRef} tabIndex={-1} className="focus:outline-none">
        <ResultSummaryHeader result={result} />
      </div>

      <ReviewStatusBanner status={uiStatus} reviewReasons={result.reviewReasons} />

      {result.warnings.length > 0 ? (
        <div className="space-y-2.5">
          {result.warnings.map((warningText, index) => (
            <InlineWarning
              key={`${result.analysisId}-warn-${index}`}
              tone="info"
              title="ملاحظة مصاحبة للنتيجة"
              description={warningText}
            />
          ))}
        </div>
      ) : null}

      <div className="grid gap-5 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <GradCamComparisonViewer result={result} />
        </div>
        <div className="space-y-5 xl:col-span-5">
          <ProbabilityDistributionChart result={result} />
        </div>
      </div>

      <UncertaintyPanel result={result} />

      <TechnicalDetailsAccordion result={result} />

      <AcademicDisclaimerBanner />
    </section>
  );
}
