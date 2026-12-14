import { Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/layout/AppShell";
import { AboutPage } from "@/pages/AboutPage";
import { AnalysisResultPage } from "@/pages/AnalysisResultPage";
import { AnalyzePage } from "@/pages/AnalyzePage";
import { HomePage } from "@/pages/HomePage";
import { MethodologyPage } from "@/pages/MethodologyPage";
import { ModelPage } from "@/pages/ModelPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

/**
 * Exact Section 12 SPA routing table:
 * - /               Overview
 * - /analyze        Analyze retinal image
 * - /analysis/demo  Demo result using clearly labeled mock data
 * - /model          Model and performance
 * - /methodology    Methodology and CCS mapping
 * - /about          Project scope, team, and limitations
 * - *               Not found
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/analyze" element={<AnalyzePage />} />
        <Route path="/analysis/demo" element={<AnalysisResultPage />} />
        <Route path="/model" element={<ModelPage />} />
        <Route path="/methodology" element={<MethodologyPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
