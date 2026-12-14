export type NavIconKey =
  | "overview"
  | "analyze"
  | "demo"
  | "model"
  | "methodology"
  | "about";

export interface NavItem {
  id: string;
  path: string;
  label: string;
  shortLabel: string;
  description: string;
  icon: NavIconKey;
  group: "workspace" | "reference";
}

export const NAV_ITEMS: readonly NavItem[] = [
  {
    id: "overview",
    path: "/",
    label: "نظرة عامة",
    shortLabel: "الرئيسية",
    description: "ملخص النظام الأكاديمي وسير العمل",
    icon: "overview",
    group: "workspace",
  },
  {
    id: "analyze",
    path: "/analyze",
    label: "تحليل صورة",
    shortLabel: "تحليل",
    description: "رفع صورة قاع عين وتشغيل التحليل التجريبي",
    icon: "analyze",
    group: "workspace",
  },
  {
    id: "demo",
    path: "/analysis/demo",
    label: "معاينة تجريبية",
    shortLabel: "معاينة",
    description: "استعراض حالات النتيجة ببيانات محاكاة محددة",
    icon: "demo",
    group: "workspace",
  },
  {
    id: "model",
    path: "/model",
    label: "النموذج",
    shortLabel: "النموذج",
    description: "بنية EfficientNet-B0 والمؤشرات الموثّقة",
    icon: "model",
    group: "reference",
  },
  {
    id: "methodology",
    path: "/methodology",
    label: "المنهجية",
    shortLabel: "المنهجية",
    description: "خط المعالجة وربط العلوم المعرفية الحاسوبية",
    icon: "methodology",
    group: "reference",
  },
  {
    id: "about",
    path: "/about",
    label: "عن المشروع",
    shortLabel: "عن المشروع",
    description: "السياق الأكاديمي، الفريق، والقيود الأخلاقية",
    icon: "about",
    group: "reference",
  },
] as const;

export const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "نظرة عامة",
    subtitle: "نظام أكاديمي تجريبي لتحليل صور قاع العين وتقدير عدم اليقين",
  },
  "/analyze": {
    title: "تحليل صورة قاع العين",
    subtitle: "رفع صورة محليًا ومعاينة مخرجات التصنيف التجريبية وخريطة Grad-CAM",
  },
  "/analysis/demo": {
    title: "نتيجة التحليل التجريبية",
    subtitle: "بيئة عرض لحالات التنبؤ وعدم اليقين وقواعد المراجعة البشرية",
  },
  "/model": {
    title: "النموذج والأداء الموثّق",
    subtitle: "المواصفات المعتمدة لنموذج EfficientNet-B0 وحدود التعميم الخارجي",
  },
  "/methodology": {
    title: "المنهجية والربط المعرفي",
    subtitle: "خط المعالجة العلمي وربط النظام بمستويات مار في العلوم المعرفية الحاسوبية",
  },
  "/about": {
    title: "عن مشروع RetinaCog",
    subtitle: "النطاق الأكاديمي لمقرر AI315 وحدود الاستخدام وإخلاء المسؤولية",
  },
};
