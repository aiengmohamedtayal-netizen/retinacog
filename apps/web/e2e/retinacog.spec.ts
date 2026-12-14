import { createRequire } from "node:module";
import { expect, test } from "@playwright/test";

const require = createRequire(import.meta.url);

// Minimal valid 1x1 PNG buffer (no external patient photo)
const MINIMAL_PNG_BASE64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

const VIEWPORTS = [
  { name: "mobile-320", width: 320, height: 568 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1280", width: 1280, height: 720 },
  { name: "desktop-1440", width: 1440, height: 900 },
] as const;

test.describe("RetinaCog E2E Flows & Responsive Verification", () => {
  test("verifies RTL metadata, full Analyze workflow, Grad-CAM tabs, theme persistence, and 404 route", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto("/");

    // Arabic + RTL document root + initial dark theme
    await expect(page.locator("html")).toHaveAttribute("lang", "ar");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.locator("html")).toHaveClass(/dark/);

    // Overview page primary & secondary CTAs
    await expect(page.getByRole("link", { name: /ابدأ تحليل صورة/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /اعرف كيف يعمل النظام/ })).toBeVisible();

    // Navigate to Analyze page
    await page.getByRole("link", { name: /ابدأ تحليل صورة/ }).click();
    await expect(page).toHaveURL(/\/analyze$/);

    const runButton = page.getByRole("button", { name: /تشغيل التحليل/ });
    await expect(runButton).toBeDisabled();

    // Upload synthetic PNG file
    const fileInput = page.locator('input[type="file"]');
    await fileInput.setInputFiles({
      name: "synthetic_fundus_review.png",
      mimeType: "image/png",
      buffer: Buffer.from(MINIMAL_PNG_BASE64, "base64"),
    });

    await expect(page.getByText("synthetic_fundus_review.png")).toBeVisible();
    await expect(runButton).toBeEnabled();

    // Run mocked analysis
    await runButton.click();

    // Wait for result workspace (review_required because filename contains "review")
    await expect(page.getByText("REVIEW_REQUIRED")).toBeVisible({ timeout: 10_000 });
    await expect(
      page.getByText(/المناطق التي أثرت في قرار النموذج، ولا تمثل تحديدًا مؤكدًا للآفات/),
    ).toBeVisible();

    // Switch Grad-CAM tabs
    await page.getByRole("tab", { name: "الصورة الأصلية" }).click();
    await page.getByRole("tab", { name: "Grad-CAM" }).click();
    await page.getByRole("tab", { name: "مقارنة" }).click();

    // Expand technical details accordion and verify expanded-only content
    await page.getByRole("button", { name: /التفاصيل التقنية ومعايرة الاحتمالات/ }).click();
    await expect(page.getByText("التمييز بين الاحتمالات الخام والمعايرة")).toBeVisible();
    await expect(page.getByText("T = 0.9135")).toBeVisible();
    await expect(page.getByText("features[-1]").first()).toBeVisible();

    // Toggle light theme and verify persistence across reload
    await page.getByRole("button", { name: "فاتح", exact: true }).click();
    await expect(page.locator("html")).toHaveClass(/light/);
    await page.reload();
    await expect(page.locator("html")).toHaveClass(/light/);

    // Check Demo, Model, Methodology, About, and Unknown 404 route
    await page.goto("/analysis/demo");
    await expect(page.getByText("بيانات تجريبية للواجهة").first()).toBeVisible();

    await page.goto("/model");
    await expect(page.getByText(/0\.7678/).first()).toBeVisible();
    await expect(page.getByText(/400\/521/).first()).toBeVisible();
    await expect(page.getByText(/float32/).first()).toBeVisible();

    await page.goto("/methodology");
    await expect(page.getByText(/Marr's Computational Level/)).toBeVisible();

    await page.goto("/about");
    await expect(page.getByText("عضو الفريق 01")).toBeVisible();

    await page.goto("/unknown-route-check");
    await expect(page.getByText("الصفحة المطلوبة غير موجودة")).toBeVisible();
  });

  test("passes real-browser axe-core WCAG 2.2 AA & color-contrast checks in dark and light modes", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });

    const routesToAudit = ["/", "/analyze", "/analysis/demo", "/model", "/methodology", "/about"];
    for (const theme of ["dark", "light"] as const) {
      await page.goto("/");
      await page.evaluate((t) => window.localStorage.setItem("retinacog-theme", t), theme);

      for (const route of routesToAudit) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");
        await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });

        const violations = await page.evaluate(async () => {
          type AxeWindow = Window & {
            axe: {
              run: (
                context: Document,
                options: Record<string, unknown>,
              ) => Promise<{
                violations: Array<{
                  id: string;
                  impact: string;
                  nodes: Array<{ html: string; failureSummary: string }>;
                }>;
              }>;
            };
          };
          const results = await (window as unknown as AxeWindow).axe.run(document, {
            runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"] },
          });
          return results.violations.map((v) => ({
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.slice(0, 3).map((n) => ({ html: n.html, summary: n.failureSummary })),
          }));
        });

        expect(
          violations,
          `WCAG AA / contrast violations on ${route} in ${theme} theme: ${JSON.stringify(violations, null, 2)}`,
        ).toEqual([]);
      }
    }
  });

  for (const vp of VIEWPORTS) {
    test(`ensures zero horizontal overflow and responsive navigation at ${vp.name} (${vp.width}x${vp.height})`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of ["/", "/analyze", "/analysis/demo", "/model", "/methodology", "/about"]) {
        await page.goto(route);
        await page.waitForLoadState("networkidle");

        const hasOverflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth > window.innerWidth + 1;
        });

        expect(hasOverflow, `Horizontal overflow detected on ${route} at ${vp.name}`).toBe(false);
      }

      // Check sidebar vs mobile bottom nav visibility
      await page.goto("/");
      if (vp.width < 1024) {
        await expect(page.getByRole("navigation", { name: "التنقل السفلي للجوال" })).toBeVisible();
      } else {
        await expect(page.getByRole("complementary", { name: "القائمة الجانبية الرئيسية" })).toBeVisible();
      }
    });
  }
});
