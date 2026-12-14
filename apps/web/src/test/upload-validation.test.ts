import { describe, expect, it } from "vitest";
import { validateRetinalImageFile } from "@/features/analysis/schemas/validation";

describe("validateRetinalImageFile", () => {
  it("accepts valid JPG, JPEG, and PNG files within size limit", () => {
    expect(
      validateRetinalImageFile({ name: "eye_01.jpg", type: "image/jpeg", size: 120_000 }),
    ).toEqual({ valid: true });
    expect(
      validateRetinalImageFile({ name: "EYE_02.JPEG", type: "image/jpeg", size: 250_000 }),
    ).toEqual({ valid: true });
    expect(
      validateRetinalImageFile({ name: "retina.png", type: "image/png", size: 512_000 }),
    ).toEqual({ valid: true });
  });

  it("rejects empty files", () => {
    const result = validateRetinalImageFile({ name: "empty.png", type: "image/png", size: 0 });
    expect(result.valid).toBe(false);
    expect(result.errorCode).toBe("EMPTY_FILE");
  });

  it("rejects unsupported MIME types or extensions", () => {
    const pdf = validateRetinalImageFile({ name: "report.pdf", type: "application/pdf", size: 5000 });
    expect(pdf.valid).toBe(false);
    expect(pdf.errorCode).toBe("INVALID_TYPE");

    const spoofed = validateRetinalImageFile({
      name: "malware.jpg",
      type: "application/octet-stream",
      size: 5000,
    });
    expect(spoofed.valid).toBe(false);
    expect(spoofed.errorCode).toBe("INVALID_TYPE");
  });

  it("rejects files exceeding configured size limit", () => {
    const oversized = validateRetinalImageFile(
      { name: "large.png", type: "image/png", size: 12 * 1024 * 1024 },
      10 * 1024 * 1024,
    );
    expect(oversized.valid).toBe(false);
    expect(oversized.errorCode).toBe("FILE_TOO_LARGE");
  });
});
