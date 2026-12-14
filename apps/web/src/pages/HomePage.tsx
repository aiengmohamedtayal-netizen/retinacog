import {
  AlertTriangle,
  ArrowLeft,
  BrainCircuit,
  Cpu,
  Eye,
  FlaskConical,
  Gauge,
  ScanEye,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AcademicDisclaimerBanner } from "@/components/common/AcademicDisclaimerBanner";
import { BdiValue } from "@/components/common/BdiValue";
import { DemoModeBadge } from "@/components/feedback/DemoModeBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { APP_ENV } from "@/config/env";
import { DR_CLASSES, MODEL_CONFIG } from "@/config/model";
import { formatMetricFourDecimals, formatThreshold } from "@/lib/formatters";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "رفع الصورة",
    en: "Upload",
    desc: "اختيار صورة قاع عين بصيغة JPG أو PNG مع تحقق أولي فوري.",
    Icon: Upload,
  },
  {
    step: "02",
    title: "المعالجة الأولية",
    en: "Preprocessing",
    desc: "تحويل الأبعاد إلى RGB 224×224 وتطبيع القيم بما يوافق التدريب.",
    Icon: SlidersHorizontal,
  },
  {
    step: "03",
    title: "استدلال النموذج",
    en: "EfficientNet-B0",
    desc: "استخراج الميزات البصرية وحساب درجات الفئات الخمس.",
    Icon: Cpu,
  },
  {
    step: "04",
    title: "تقدير عدم اليقين",
    en: "Uncertainty",
    desc: "تطبيق Temperature Scaling وحساب الثقة المعايرة والإنتروبيا المطبّعة.",
    Icon: Gauge,
  },
  {
    step: "05",
    title: "التفسير البصري",
    en: "Grad-CAM",
    desc: "إبراز المناطق المؤثرة مكانيًا من الطبقة features[-1].",
    Icon: Eye,
  },
  {
    step: "06",
    title: "سياسة المراجعة",
    en: "Review Policy",
    desc: "تفعيل توصية Human-in-the-Loop عند تجاوز عتبات عدم اليقين.",
    Icon: ShieldCheck,
  },
] as const;

export function HomePage() {
  return (
    <div className="space-y-6">
      {/* Hero / Academic Product Overview */}
      <section aria-labelledby="home-hero-heading" className="retinacog-card p-6 sm:p-8">
        <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline">
                <BdiValue>{MODEL_CONFIG.courseTitle}</BdiValue>
              </Badge>
              {APP_ENV.isMockMode ? <DemoModeBadge /> : null}
              <Badge variant="info">المرحلة 06 · واجهة أمامية</Badge>
            </div>

            <div className="space-y-2.5">
              <h1
                id="home-hero-heading"
                className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl"
              >
                منصة <BdiValue className="text-primary">RetinaCog</BdiValue> الأكاديمية لتحليل صور
                قاع العين وتقدير عدم اليقين
              </h1>
              <p className="max-w-2xl text-sm sm:text-base text-muted-foreground leading-relaxed">
                واجهة بحثية تجريبية تستعرض تقدير درجات اعتلال الشبكية السكري عبر خمس فئات باستخدام
                بنية <BdiValue>{MODEL_CONFIG.architecture}</BdiValue>، مع معايرة حرارية للاحتمالات،
                وقياس للإنتروبيا التنبؤية، وتفسير بصري عبر <BdiValue>Grad-CAM</BdiValue> ضمن إطار{" "}
                <BdiValue>Human-in-the-Loop</BdiValue>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button asChild size="lg">
                <Link to="/analyze">
                  <ScanEye className="h-4 w-4" aria-hidden="true" />
                  <span>ابدأ تحليل صورة</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link to="/methodology">
                  <BrainCircuit className="h-4 w-4" aria-hidden="true" />
                  <span>اعرف كيف يعمل النظام</span>
                </Link>
              </Button>
              <Button asChild variant="ghost" size="default">
                <Link to="/analysis/demo">
                  <FlaskConical className="h-4 w-4" aria-hidden="true" />
                  <span>معاينة نتيجة تجريبية</span>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>

          {/* Project status compact summary */}
          <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 sm:p-5 lg:col-span-4">
            <p className="text-xs font-semibold text-muted-foreground">مؤشرات حالة المشروع</p>
            <dl className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
                <dt className="text-muted-foreground">النموذج المرجعي</dt>
                <dd className="font-semibold text-foreground">
                  <BdiValue>{MODEL_CONFIG.architecture}</BdiValue>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
                <dt className="text-muted-foreground">دقة الاختبار الداخلي (<BdiValue>float32</BdiValue>)</dt>
                <dd className="font-semibold text-foreground">
                  <BdiValue numeric>
                    {formatMetricFourDecimals(MODEL_CONFIG.internalTestAccuracy)} (
                    {MODEL_CONFIG.internalTestFraction})
                  </BdiValue>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
                <dt className="text-muted-foreground">أفضل Validation Macro F1</dt>
                <dd className="font-semibold text-foreground">
                  <BdiValue numeric>
                    {formatMetricFourDecimals(MODEL_CONFIG.bestValidationMacroF1)}
                  </BdiValue>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-2">
                <dt className="text-muted-foreground">عتبة الثقة / الإنتروبيا</dt>
                <dd className="font-semibold text-foreground">
                  <BdiValue numeric>
                    {formatThreshold(MODEL_CONFIG.confidenceThreshold)} /{" "}
                    {formatThreshold(MODEL_CONFIG.entropyThreshold)}
                  </BdiValue>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted-foreground">حالة التكامل الخلفي</dt>
                <dd>
                  <Badge variant="accent">محوّل تجريبي جاهز لـ FastAPI</Badge>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Non-clinical disclaimer prominent early */}
      <AcademicDisclaimerBanner />

      {/* Workflow Preview */}
      <section aria-labelledby="workflow-heading" className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="workflow-heading" className="text-lg font-semibold text-foreground">
              مسار التحليل في النظام
            </h2>
            <p className="text-sm text-muted-foreground">
              تسلسل واضح من استقبال الصورة حتى قرار المراجعة البشرية دون ادّعاء تشخيص آلي.
            </p>
          </div>
          <Button asChild variant="ghost" size="sm">
            <Link to="/methodology">
              <span>تفاصيل المنهجية</span>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </Button>
        </div>

        <ol className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {WORKFLOW_STEPS.map(({ step, title, en, desc, Icon }) => (
            <li key={step} className="retinacog-card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <span className="font-mono text-xs font-semibold text-muted-foreground metric-value">
                  {step}
                </span>
              </div>
              <div className="mt-3 space-y-1">
                <h3 className="text-sm font-semibold text-foreground">
                  {title}{" "}
                  <BdiValue className="text-xs font-normal text-muted-foreground">({en})</BdiValue>
                </h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{desc}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Five-class overview */}
      <section aria-labelledby="classes-heading" className="space-y-3">
        <div>
          <h2 id="classes-heading" className="text-lg font-semibold text-foreground">
            نظرة عامة على فئات التصنيف الخمس
          </h2>
          <p className="text-sm text-muted-foreground">
            يقدّر النموذج توزيعًا احتماليًا عبر خمس فئات معيارية مع الحفاظ على التسميات القياسية.
          </p>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
          {DR_CLASSES.map((cls) => (
            <Card key={cls.code}>
              <CardContent className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="outline">
                    الفئة <BdiValue numeric>{cls.index}</BdiValue>
                  </Badge>
                  <code
                    dir="ltr"
                    className="rounded bg-surface px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary"
                  >
                    {cls.code}
                  </code>
                </div>
                <h3 className="text-sm font-semibold text-foreground">{cls.shortArabicLabel}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {cls.academicSummary}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Model summary + Internal vs External warning */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>ملخص النموذج الموثّق</CardTitle>
            <CardDescription>
              نتائج التدريب والمعايرة المثبتة لمرحلة التطوير الحالية من المشروع.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border-subtle bg-surface p-3.5">
                <p className="text-xs text-muted-foreground">البنية والمدخلات</p>
                <p className="mt-1 font-semibold text-foreground">
                  <BdiValue>{MODEL_CONFIG.architecture}</BdiValue>
                </p>
                <p className="text-xs text-muted-foreground">
                  <BdiValue>{MODEL_CONFIG.inputSpec}</BdiValue>
                </p>
              </div>
              <div className="rounded-xl border border-border-subtle bg-surface p-3.5">
                <p className="text-xs text-muted-foreground">أفضل نقطة تحقق</p>
                <p className="mt-1 font-semibold text-foreground">
                  <BdiValue>{MODEL_CONFIG.bestStage}</BdiValue> · Epoch{" "}
                  <BdiValue numeric>{MODEL_CONFIG.bestEpoch}</BdiValue>
                </p>
                <p className="text-xs text-muted-foreground">
                  Macro F1:{" "}
                  <BdiValue numeric>
                    {formatMetricFourDecimals(MODEL_CONFIG.bestValidationMacroF1)}
                  </BdiValue>
                </p>
              </div>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/model">
                <span>استعراض صفحة النموذج الكاملة</span>
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>

        <Card className="border-warning/35">
          <CardHeader>
            <div className="flex items-center gap-2 text-warning-text">
              <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <CardTitle>تحذير الأداء الداخلي مقابل الاختبار الخارجي</CardTitle>
            </div>
            <CardDescription>
              شفافية علمية حول حدود التعميم قبل أي تفسير لمخرجات النموذج.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground leading-relaxed">
            <p>
              تبلغ دقة الاختبار الداخلي الموثّقة{" "}
              <BdiValue numeric className="font-semibold text-foreground">
                {formatMetricFourDecimals(MODEL_CONFIG.internalTestAccuracy)} (
                {MODEL_CONFIG.internalTestFraction})
              </BdiValue>{" "}
              بدقة <BdiValue>{MODEL_CONFIG.internalEvaluationPrecision}</BdiValue>، لكنها تنخفض في
              الاختبار الخارجي على <BdiValue>IDRiD</BdiValue> إلى نحو{" "}
              <BdiValue numeric className="font-semibold text-foreground">
                45%
              </BdiValue>{" "}
              بسبب الانزياح المجالي (<BdiValue>Domain Shift</BdiValue>)، مع تصنيف{" "}
              <BdiValue numeric className="font-semibold text-foreground">
                98
              </BdiValue>{" "}
              من أصل{" "}
              <BdiValue numeric className="font-semibold text-foreground">
                168
              </BdiValue>{" "}
              مثالًا من فئة <BdiValue>Moderate</BdiValue> كـ <BdiValue>No_DR</BdiValue>.
            </p>
            <Button asChild variant="outline" size="sm">
              <Link to="/model">
                <span>مراجعة تحليل الانزياح المجالي</span>
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
