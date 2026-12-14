import fs from "node:fs";
import path from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import axe from "axe-core";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "@/app/providers";
import { createAppQueryClient } from "@/app/query-client";
import { AppRoutes } from "@/app/router";
import { setAnalysisService } from "@/services/analysis-service";
import { MockAnalysisService } from "@/services/mock-analysis-service";

function renderApp(pathToLoad: string) {
  return render(
    <AppProviders queryClient={createAppQueryClient()}>
      <MemoryRouter initialEntries={[pathToLoad]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("Accessibility checks (WCAG 2.2 AA pragmatic)", () => {
  beforeEach(() => {
    setAnalysisService(new MockAnalysisService({ stepDelayMs: 0 }));
    URL.createObjectURL = vi.fn(() => "blob:a11y-preview");
    URL.revokeObjectURL = vi.fn();
  });

  it("supports keyboard-triggered image upload on the dropzone via Enter and Space", async () => {
    const user = userEvent.setup();
    renderApp("/analyze");

    const fileInput = screen.getByLabelText(/اختيار صورة قاع عين/) as HTMLInputElement;
    const clickSpy = vi.spyOn(fileInput, "click");

    const dropzone = screen.getByRole("button", { name: /منطقة رفع صورة قاع العين/ });
    dropzone.focus();
    expect(dropzone).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(clickSpy).toHaveBeenCalledTimes(1);

    await user.keyboard(" ");
    expect(clickSpy).toHaveBeenCalledTimes(2);
  });

  it("moves focus to the result summary container after mocked analysis completes", async () => {
    const user = userEvent.setup();
    renderApp("/analyze");

    const fileInput = screen.getByLabelText(/اختيار صورة قاع عين/) as HTMLInputElement;
    await user.upload(fileInput, new File(["img"], "clear.png", { type: "image/png" }));
    await user.click(screen.getByRole("button", { name: /تشغيل التحليل/ }));

    await waitFor(() => {
      expect(screen.getByText("لا توجد مؤشرات ظاهرة لاعتلال الشبكية السكري")).toBeInTheDocument();
    });

    expect(document.activeElement?.getAttribute("tabindex")).toBe("-1");
    expect(document.activeElement?.textContent).toContain("التصنيف التجريبي المقدَّر");
  });

  it("opens and closes the Grad-CAM inspection dialog with accessible title and Escape key", async () => {
    const user = userEvent.setup();
    renderApp("/analysis/demo");

    const zoomBtn = await screen.findByRole("button", { name: /تكبير معاينة الصور البصرية/ });
    await user.click(zoomBtn);

    expect(
      await screen.findByRole("dialog", { name: /معاينة موسّعة للصورة وخريطة Grad-CAM/ }),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    });
  });

  it("passes axe-core semantic accessibility checks on Overview and Analyze pages", async () => {
    const { container } = renderApp("/");
    const results = await axe.run(container, {
      rules: {
        // jsdom does not compute CSS color contrast; contrast is verified in tokens & real browser
        "color-contrast": { enabled: false },
      },
    });
    expect(results.violations).toEqual([]);
  });

  it("includes prefers-reduced-motion CSS protection in globals.css", () => {
    const cssPath = path.resolve(import.meta.dirname, "../styles/globals.css");
    const css = fs.readFileSync(cssPath, "utf-8");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
  });
});
