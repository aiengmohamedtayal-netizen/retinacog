import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

// Pin the environment values the unit tests are written against so results
// never depend on a developer's local .env file (e.g. VITE_ANALYSIS_MODE=http
// for real-backend work). Setup files run before each test file is imported,
// so module-level config (APP_ENV in @/config/env) is computed from these
// values; beforeEach/afterEach re-stub and restore them around every test so
// runtime import.meta.env reads are isolated too.
const TEST_ENV: Record<string, string> = {
  VITE_ANALYSIS_MODE: "mock",
  VITE_DATA_MODE: "",
  VITE_API_BASE_URL: "http://localhost:8000",
  VITE_MAX_UPLOAD_MB: "10",
};

function stubTestEnv() {
  for (const [key, value] of Object.entries(TEST_ENV)) {
    vi.stubEnv(key, value);
  }
}

stubTestEnv();

beforeEach(() => {
  stubTestEnv();
});

// ResizeObserver polyfill for Recharts in jsdom
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}

if (typeof window !== "undefined") {
  window.ResizeObserver = ResizeObserverMock;

  if (!window.matchMedia) {
    Object.defineProperty(window, "matchMedia", {
      writable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("dark"),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
  }

  // URL.createObjectURL / revokeObjectURL mocks for file preview lifecycle tests
  if (!URL.createObjectURL) {
    URL.createObjectURL = vi.fn(() => "blob:mock-retinal-preview");
  }
  if (!URL.revokeObjectURL) {
    URL.revokeObjectURL = vi.fn();
  }
}

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});
