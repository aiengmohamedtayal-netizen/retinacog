import { useCallback, useEffect, useRef, useState } from "react";
import { sanitizeFileName } from "@/lib/formatters";
import { validateRetinalImageFile } from "../schemas/validation";

export interface SelectedImageState {
  file: File;
  displayName: string;
  sizeBytes: number;
  mimeType: string;
  previewUrl: string;
}

export function useImageUpload() {
  const [selected, setSelected] = useState<SelectedImageState | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const objectUrlRef = useRef<string | null>(null);

  const revokeActiveUrl = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      revokeActiveUrl();
    };
  }, [revokeActiveUrl]);

  const selectFile = useCallback(
    (file: File | null | undefined): boolean => {
      setIsDragOver(false);
      if (!file) return false;

      const check = validateRetinalImageFile(file);
      if (!check.valid) {
        setValidationError(check.errorMessage ?? "تعذّر قبول الملف المحدد.");
        return false;
      }

      revokeActiveUrl();
      const previewUrl = URL.createObjectURL(file);
      objectUrlRef.current = previewUrl;

      setValidationError(null);
      setSelected({
        file,
        displayName: sanitizeFileName(file.name),
        sizeBytes: file.size,
        mimeType: file.type,
        previewUrl,
      });
      return true;
    },
    [revokeActiveUrl],
  );

  const clearFile = useCallback(() => {
    revokeActiveUrl();
    setSelected(null);
    setValidationError(null);
    setIsDragOver(false);
  }, [revokeActiveUrl]);

  const clearError = useCallback(() => {
    setValidationError(null);
  }, []);

  return {
    selected,
    validationError,
    isDragOver,
    setIsDragOver,
    selectFile,
    clearFile,
    clearError,
  };
}
