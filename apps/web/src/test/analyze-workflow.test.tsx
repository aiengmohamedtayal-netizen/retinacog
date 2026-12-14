import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "@/app/providers";
import { createAppQueryClient } from "@/app/query-client";
import { AppRoutes } from "@/app/router";
import { setAnalysisService } from "@/services/analysis-service";
import { MockAnalysisService } from "@/services/mock-analysis-service";

function renderAt(path: string) {
  const queryClient = createAppQueryClient();
  return render(
    <AppProviders queryClient={queryClient}>
      <MemoryRouter initialEntries={[path]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("Analyze page integration workflows", () => {
  const createUrlSpy = vi.fn(() => "blob:mock-retinal-preview");
  const revokeUrlSpy = vi.fn();

  beforeEach(() => {
    window.localStorage.clear();
    setAnalysisService(new MockAnalysisService({ stepDelayMs: 0 }));
    URL.createObjectURL = createUrlSpy;
    URL.revokeObjectURL = revokeUrlSpy;
    createUrlSpy.mockClear();
    revokeUrlSpy.mockClear();
  });

  afterEach(() => {
    setAnalysisService(new MockAnalysisService());
  });

  it("keeps Analyze disabled initially, previews a valid file, runs mocked analysis, and never stores image in localStorage", async () => {
    const user = userEvent.setup();
    renderAt("/analyze");

    const runButton = screen.getByRole("button", { name: /تشغيل التحليل/ });
    expect(runButton).toBeDisabled();

    const fileInput = screen.getByLabelText(/اختيار صورة قاع عين/) as HTMLInputElement;
    const validFile = new File(["mock-retinal-bytes"], "clear_scan.png", { type: "image/png" });

    await user.upload(fileInput, validFile);

    expect(screen.getByText("clear_scan.png")).toBeInTheDocument();
    expect(runButton).toBeEnabled();
    expect(createUrlSpy).toHaveBeenCalledTimes(1);

    await user.click(runButton);

    await waitFor(() => {
      expect(screen.getByText("لا توجد مؤشرات ظاهرة لاعتلال الشبكية السكري")).toBeInTheDocument();
    });

    // Security & Privacy check: uploaded image must never be written to localStorage
    expect(JSON.stringify(window.localStorage)).not.toContain("clear_scan");
    expect(JSON.stringify(window.localStorage)).not.toContain("mock-retinal-bytes");
  });

  it("supports replacing and removing a selected image while revoking object URLs", async () => {
    const user = userEvent.setup();
    renderAt("/analyze");

    const fileInput = screen.getByLabelText(/اختيار صورة قاع عين/) as HTMLInputElement;
    const firstFile = new File(["first"], "scan_a.jpg", { type: "image/jpeg" });
    const secondFile = new File(["second"], "scan_b.png", { type: "image/png" });

    await user.upload(fileInput, firstFile);
    expect(screen.getByText("scan_a.jpg")).toBeInTheDocument();

    await user.upload(fileInput, secondFile);
    expect(screen.getByText("scan_b.png")).toBeInTheDocument();
    expect(revokeUrlSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /إزالة/ }));
    expect(screen.queryByText("scan_b.png")).not.toBeInTheDocument();
    expect(revokeUrlSpy).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button", { name: /تشغيل التحليل/ })).toBeDisabled();
  });

  it("shows validation error for invalid file types", () => {
    renderAt("/analyze");
    const fileInput = screen.getByLabelText(/اختيار صورة قاع عين/) as HTMLInputElement;
    const invalidFile = new File(["%PDF-1.4"], "notes.pdf", { type: "application/pdf" });

    fireEvent.change(fileInput, { target: { files: [invalidFile] } });

    expect(screen.getByRole("alert")).toHaveTextContent(/صيغة الملف غير مدعومة/);
    expect(screen.getByRole("button", { name: /تشغيل التحليل/ })).toBeDisabled();
  });

  it("renders review-required, Grad-CAM unavailable, and API-failure scenarios cleanly", async () => {
    const user = userEvent.setup();
    renderAt("/analyze");

    const fileInput = screen.getByLabelText(/اختيار صورة قاع عين/) as HTMLInputElement;
    const file = new File(["bytes"], "sample.png", { type: "image/png" });
    await user.upload(fileInput, file);

    // 1. Review required
    await user.click(screen.getByRole("radio", { name: /مراجعة بشرية مطلوبة/ }));
    await user.click(screen.getByRole("button", { name: /تشغيل التحليل/ }));
    await waitFor(() => {
      expect(screen.getByText("REVIEW_REQUIRED")).toBeInTheDocument();
    });

    // 2. Grad-CAM unavailable
    await user.click(screen.getByRole("radio", { name: /تعذّر توليد Grad-CAM/ }));
    await user.click(screen.getByRole("button", { name: /تشغيل التحليل/ }));
    await waitFor(() => {
      expect(screen.getByText(/خريطة Grad-CAM غير متوفرة لهذه العينة/)).toBeInTheDocument();
    });

    // 3. API failure
    await user.click(screen.getByRole("radio", { name: /محاكاة خطأ اتصال/ }));
    await user.click(screen.getByRole("button", { name: /تشغيل التحليل/ }));
    await waitFor(() => {
      expect(screen.getByText("MOCK_API_FAILURE")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "إعادة المحاولة" })).toBeInTheDocument();
    });
  });
});
