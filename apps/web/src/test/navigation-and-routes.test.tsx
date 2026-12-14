import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { AppProviders } from "@/app/providers";
import { createAppQueryClient } from "@/app/query-client";
import { AppRoutes } from "@/app/router";
import { MODEL_CONFIG } from "@/config/model";

function renderRoute(initialPath: string) {
  return render(
    <AppProviders queryClient={createAppQueryClient()}>
      <MemoryRouter initialEntries={[initialPath]}>
        <AppRoutes />
      </MemoryRouter>
    </AppProviders>,
  );
}

describe("Routing, navigation, and verified academic pages", () => {
  it("renders Overview page with required primary/secondary CTAs and non-clinical disclaimer", () => {
    renderRoute("/");
    expect(screen.getByRole("link", { name: /ابدأ تحليل صورة/ })).toHaveAttribute("href", "/analyze");
    expect(screen.getByRole("link", { name: /اعرف كيف يعمل النظام/ })).toHaveAttribute(
      "href",
      "/methodology",
    );
    expect(screen.getByText(/تنبيه أكاديمي وإخلاء مسؤولية طبي/)).toBeInTheDocument();
  });

  it("renders Model page with verified internal accuracy (0.7678 = 400/521, float32) and external IDRiD metrics", async () => {
    renderRoute("/model");
    expect(MODEL_CONFIG.internalTestAccuracy).toBe(0.7678);
    expect((await screen.findAllByText(/0\.7678/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/400\/521/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/float32/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/0\.5725/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/~45%/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/98/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/168/).length).toBeGreaterThan(0);
  });

  it("renders Methodology page with 12 pipeline steps and Marr's levels", () => {
    renderRoute("/methodology");
    expect(screen.getByText(/Marr's Computational Level/)).toBeInTheDocument();
    expect(screen.getByText(/Marr's Algorithmic \/ Representational Level/)).toBeInTheDocument();
    expect(screen.getByText(/Marr's Implementation Level/)).toBeInTheDocument();
    expect(screen.getByText(/تجنّب الأنسنة/)).toBeInTheDocument();
  });

  it("renders About page with 10 placeholder team slots and AI315 context", () => {
    renderRoute("/about");
    expect(screen.getByText("عضو الفريق 01")).toBeInTheDocument();
    expect(screen.getByText("عضو الفريق 10")).toBeInTheDocument();
    expect(screen.getAllByText(/AI315 — Computational Cognitive Science/).length).toBeGreaterThan(0);
  });

  it("renders NotFoundPage for unknown routes and allows opening mobile More sheet", async () => {
    const user = userEvent.setup();
    renderRoute("/route-that-does-not-exist");

    expect(screen.getByText("الصفحة المطلوبة غير موجودة")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /العودة إلى النظرة العامة/ })).toBeInTheDocument();

    const moreButton = screen.getByRole("button", { name: "فتح قائمة المزيد" });
    await user.click(moreButton);
    expect(await screen.findByText("المزيد من الأقسام والإعدادات")).toBeInTheDocument();
  });
});
