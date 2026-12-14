import { AlertCircle, CheckCircle2, ImagePlus, RefreshCw, ShieldCheck, Trash2, UploadCloud } from "lucide-react";
import { type ChangeEvent, type DragEvent, type KeyboardEvent, useId, useRef } from "react";
import { BdiValue } from "@/components/common/BdiValue";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { APP_ENV } from "@/config/env";
import type { SelectedImageState } from "@/features/analysis/hooks/useImageUpload";
import { cn } from "@/lib/cn";
import { formatFileSize } from "@/lib/formatters";

export interface ImageDropZoneProps {
  selected: SelectedImageState | null;
  validationError: string | null;
  isDragOver: boolean;
  disabled?: boolean;
  onDragOverChange: (active: boolean) => void;
  onSelectFile: (file: File | null | undefined) => boolean;
  onClearFile: () => void;
}

export function ImageDropZone({
  selected,
  validationError,
  isDragOver,
  disabled = false,
  onDragOverChange,
  onSelectFile,
  onClearFile,
}: ImageDropZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  const triggerFilePicker = () => {
    if (disabled) return;
    inputRef.current?.click();
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    onSelectFile(file);
    // Reset native value so selecting the same file again after clearing triggers onChange
    event.target.value = "";
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      triggerFilePicker();
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (!disabled && !isDragOver) {
      onDragOverChange(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    onDragOverChange(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    onDragOverChange(false);
    if (disabled) return;
    const file = event.dataTransfer.files?.[0];
    onSelectFile(file);
  };

  const describedBy = validationError ? `${errorId} ${hintId}` : hintId;

  return (
    <div className="space-y-3">
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        onChange={handleInputChange}
        disabled={disabled}
        aria-label="اختيار صورة قاع عين بصيغة JPG أو JPEG أو PNG"
        aria-describedby={describedBy}
        aria-invalid={Boolean(validationError)}
        className="sr-only"
      />

      {!selected ? (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled}
          aria-describedby={describedBy}
          aria-label="منطقة رفع صورة قاع العين. اضغط Enter أو المسافة لاختيار ملف أو اسحب الصورة وأفلتها هنا"
          onClick={triggerFilePicker}
          onKeyDown={handleKeyDown}
          onDragOver={handleDragOver}
          onDragEnter={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          className={cn(
            "group relative flex min-h-[220px] flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
            disabled ? "pointer-events-none opacity-60" : "cursor-pointer",
            validationError
              ? "border-destructive/60 bg-destructive-soft/35"
              : isDragOver
                ? "border-primary bg-accent/65"
                : "border-border bg-surface hover:border-primary/50 hover:bg-surface-subtle",
          )}
        >
          <div
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-2xl border transition-colors",
              isDragOver
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-card text-primary",
            )}
          >
            <UploadCloud className="h-6 w-6" aria-hidden="true" />
          </div>

          <div className="space-y-1">
            <p className="text-sm sm:text-base font-semibold text-foreground">
              {isDragOver ? "أفلت صورة قاع العين هنا الآن" : "اسحب صورة قاع العين وأفلتها هنا"}
            </p>
            <p className="text-xs sm:text-sm text-muted-foreground">
              أو اضغط لاختيار ملف من جهازك — مدعوم بلوحة المفاتيح عبر{" "}
              <BdiValue className="rounded bg-card px-1.5 py-0.5 text-[11px] border border-border">
                Enter
              </BdiValue>{" "}
              أو{" "}
              <BdiValue className="rounded bg-card px-1.5 py-0.5 text-[11px] border border-border">
                Space
              </BdiValue>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Badge variant="outline">
              <BdiValue>JPG / JPEG / PNG</BdiValue>
            </Badge>
            <Badge variant="outline">
              الحد الأقصى: <BdiValue numeric>{APP_ENV.maxUploadMb} MB</BdiValue>
            </Badge>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-primary/35 bg-surface p-4 sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl border border-border bg-background sm:h-28 sm:w-28">
              <img
                src={selected.previewUrl}
                alt={`معاينة محلية لصورة قاع العين المختارة: ${selected.displayName}`}
                className="h-full w-full object-contain"
              />
            </div>

            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="info">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>الصورة جاهزة للتحليل</span>
                </Badge>
                <Badge variant="outline">
                  <BdiValue>{selected.mimeType}</BdiValue>
                </Badge>
              </div>

              <div className="space-y-0.5">
                <p className="truncate text-sm font-semibold text-foreground" title={selected.displayName}>
                  <BdiValue>{selected.displayName}</BdiValue>
                </p>
                <p className="text-xs text-muted-foreground">
                  الحجم: <BdiValue numeric>{formatFileSize(selected.sizeBytes)}</BdiValue> · معاينة
                  محلية مؤقتة في ذاكرة المتصفح فقط
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={disabled}
                  onClick={triggerFilePicker}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  استبدال الصورة
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  onClick={onClearFile}
                  className="text-destructive-text hover:bg-destructive-soft hover:text-destructive-text"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  إزالة
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {validationError ? (
        <div
          id={errorId}
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/40 bg-destructive-soft px-3.5 py-3 text-xs sm:text-sm text-destructive-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">تعذّر قبول الملف المختار</p>
            <p>{validationError}</p>
          </div>
        </div>
      ) : null}

      <div
        id={hintId}
        className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-border-subtle bg-surface-subtle px-3.5 py-2.5 text-xs text-muted-foreground"
      >
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <p className="leading-relaxed">
            اختيار الصورة لا يعني حفظها بشكل دائم؛ تُعرض محليًا داخل المتصفح فقط وتُحرَّر ذاكرتها
            تلقائيًا عند الإزالة أو الاستبدال. التحقق في الواجهة لا يغني عن التحقق الخلفي عند ربط{" "}
            <BdiValue>FastAPI</BdiValue>.
          </p>
        </div>
        {!selected ? (
          <Button
            type="button"
            variant="subtle"
            size="sm"
            disabled={disabled}
            onClick={triggerFilePicker}
            className="shrink-0"
          >
            <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
            اختيار ملف
          </Button>
        ) : null}
      </div>
    </div>
  );
}
