import { DR_CLASSES, type DrClassDefinition } from "@/config/model";

const classByCode = new Map<string, DrClassDefinition>(
  DR_CLASSES.map((item) => [item.code.toLowerCase(), item]),
);

export function getClassByIndex(index: number): DrClassDefinition {
  const safeIndex = Number.isInteger(index) && index >= 0 && index < DR_CLASSES.length ? index : 0;
  return DR_CLASSES[safeIndex] ?? DR_CLASSES[0]!;
}

export function getClassByCode(code: string): DrClassDefinition | undefined {
  return classByCode.get(code.trim().toLowerCase());
}

/**
 * Formats an Arabic + original class label pair for accessible display.
 */
export function formatClassLabel(index: number): {
  index: number;
  code: string;
  arabicLabel: string;
  shortArabicLabel: string;
  combinedAccessibleLabel: string;
} {
  const def = getClassByIndex(index);
  return {
    index: def.index,
    code: def.code,
    arabicLabel: def.arabicLabel,
    shortArabicLabel: def.shortArabicLabel,
    combinedAccessibleLabel: `${def.arabicLabel} (${def.code} - الفئة ${def.index})`,
  };
}
