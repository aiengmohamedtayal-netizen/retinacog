import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { ThemeProvider } from "@/hooks/useTheme";

describe("ThemeProvider and ThemeToggle", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark", "light");
  });

  it("defaults to dark theme and persists switching to light and system in localStorage", async () => {
    const user = userEvent.setup();

    render(
      <ThemeProvider>
        <ThemeToggle variant="segmented" />
      </ThemeProvider>,
    );

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(screen.getByRole("button", { name: "داكن" })).toHaveAttribute("aria-pressed", "true");

    await user.click(screen.getByRole("button", { name: "فاتح" }));
    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(window.localStorage.getItem("retinacog-theme")).toBe("light");

    await user.click(screen.getByRole("button", { name: "النظام" }));
    expect(window.localStorage.getItem("retinacog-theme")).toBe("system");
    expect(screen.getByRole("button", { name: "النظام" })).toHaveAttribute("aria-pressed", "true");
  });

  it("restores stored theme mode from localStorage on mount", () => {
    window.localStorage.setItem("retinacog-theme", "light");

    render(
      <ThemeProvider>
        <ThemeToggle variant="button" />
      </ThemeProvider>,
    );

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(screen.getByRole("button", { name: /تغيير المظهر/ })).toBeInTheDocument();
  });
});
