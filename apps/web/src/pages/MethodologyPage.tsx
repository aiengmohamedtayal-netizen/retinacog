import { BrainCircuit, Info, Layers, ShieldCheck } from "lucide-react";
import { AcademicDisclaimerBanner } from "@/components/common/AcademicDisclaimerBanner";
import { BdiValue } from "@/components/common/BdiValue";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const PIPELINE_STEPS = [
  {
    number: "01",
    title: "جمع مجموعات البيانات",
    en: "Dataset Acquisition",
    description:
      "تجميع صور قاع العين المصنّفة أكاديميًا وفق مقياس الفئات الخمس لاعتلال الشبكية السكري مع عزل مجموعة اختبار خارجية مستقلة (IDRiD).",
  },
  {
    number: "02",
    title: "التدقيق وفحص السلامة",
    en: "Audit & Integrity Checks",
    description:
      "التحقق من سلامة الملفات، تطابق القنوات اللونية، وجود التسميات، وخلو السجلات من التلف أو القيم المفقودة قبل أي تقسيم.",
  },
  {
    number: "03",
    title: "معالجة التكرارات وتعارض التسميات",
    en: "Duplicate & Label-Conflict Handling",
    description:
      "اكتشاف الصور المكررة أو المتقاربة بصريًا وحل تعارض التسميات لمنع تسرب البيانات بين مجموعات التدريب والتحقق والاختبار.",
  },
  {
    number: "04",
    title: "تجميد تقسيمات البيانات",
    en: "Frozen Dataset Splits",
    description:
      "تثبيت تقسيمات التدريب والتحقق والاختبار الداخلي بشكل قابل للتكرار لضمان عدالة المقارنة بين مراحل التدريب والمعايرة.",
  },
  {
    number: "05",
    title: "المعالجة الأولية للصور",
    en: "Preprocessing",
    description:
      "توحيد الأبعاد إلى RGB 224×224 وتطبيق تطبيع القيم اللونية بشكل متطابق بين التدريب وواجهة الاستدلال المستقبلية.",
  },
  {
    number: "06",
    title: "بنية النموذج EfficientNet-B0",
    en: "EfficientNet-B0 Architecture",
    description:
      "استخدام شبكة التفافية متوازنة في العمق والعرض والدقة لاستخلاص تمثيلات هرمية للأنماط البصرية في صور قاع العين.",
  },
  {
    number: "07",
    title: "نقل المعرفة والضبط الدقيق",
    en: "Transfer Learning & Fine-Tuning",
    description:
      "البدء بأوزان مدرَّبة مسبقًا ثم تنفيذ ضبط دقيق مرحلي وصولًا إلى أفضل نقطة تحقق في Stage B عند Epoch 19 (Macro F1 = 0.5725).",
  },
  {
    number: "08",
    title: "التقييم الداخلي والخارجي",
    en: "Internal & External Evaluation",
    description:
      "قياس الأداء على التقسيم الداخلي ومقارنته باختبار خارجي مستقل (IDRiD) لرصد أثر الانزياح المجالي بوضوح علمي.",
  },
  {
    number: "09",
    title: "المعايرة الحرارية للاحتمالات",
    en: "Temperature Scaling",
    description:
      "ضبط معامل الحرارة (T = 0.9135) على مجموعة التحقق لتحسين مواءمة درجات الثقة مع التكرار الفعلي للأخطاء دون تغيير الترتيب الفئوي.",
  },
  {
    number: "10",
    title: "قياس الثقة والإنتروبيا التنبؤية",
    en: "Confidence & Normalized Entropy",
    description:
      "حساب أعلى احتمال معاير إلى جانب الإنتروبيا المطبّعة على [0, 1] لرصد حالات التشتّت والتداخل بين الفئات.",
  },
  {
    number: "11",
    title: "التفسير البصري عبر Grad-CAM",
    en: "Grad-CAM Visualization",
    description:
      "حساب التدرجات المرجّحة للطبقة الأخيرة features[-1] لإظهار المناطق التي أثرت في درجة الفئة المستهدفة دون الادعاء بأنها كشف آفات مؤكد.",
  },
  {
    number: "12",
    title: "سياسة المراجعة البشرية",
    en: "Human-in-the-Loop Review",
    description:
      "تفعيل توصية المراجعة البشرية تلقائيًا عند انخفاض الثقة عن 0.40 أو تجاوز الإنتروبيا 0.45 للحفاظ على الإشراف البشري.",
  },
] as const;

const MARR_LEVELS = [
  {
    level: "المستوى الحاسوبي",
    en: "Marr's Computational Level",
    question: "ما المهمة التي ينفذها النظام ولماذا؟",
    mapping:
      "تقدير توزيع احتمالي معاير عبر خمس درجات لاعتلال الشبكية السكري، مصحوبًا بإشارة عدم يقين تحدد متى يستلزم القرار مراجعة بشرية.",
  },
  {
    level: "المستوى الخوارزمي والتمثيلي",
    en: "Marr's Algorithmic / Representational Level",
    question: "كيف تُمثَّل المدخلات وتُحوَّل إلى مخرجات؟",
    mapping:
      "تحويل الصورة إلى مصفوفة RGB 224×224، استخلاص خرائط ميزات هرمية، حساب logits، تطبيق Temperature Scaling (T = 0.9135)، حساب الإنتروبيا المطبّعة، وتوليد خريطة Grad-CAM.",
  },
  {
    level: "مستوى التنفيذ الفيزيائي",
    en: "Marr's Implementation Level",
    question: "بأي بنية برمجية وعتادية يُنفَّذ النظام؟",
    mapping:
      "نموذج EfficientNet-B0 المدرَّب بـ PyTorch، وواجهة أمامية React + TypeScript تستقبل المخرجات عبر طبقة خدمة قابلة للاستبدال (Mock الآن وFastAPI لاحقًا).",
  },
] as const;

const CCS_CONCEPTS = [
  {
    title: "الإدراك البصري الحاسوبي",
    en: "Visual Perception",
    detail:
      "نمذجة استخلاص السمات المكانية من التدرجات اللونية والحواف والأنسجة البصرية عبر طبقات التفافية متسلسلة دون تشبيه ذلك بالإدراك البشري الحي.",
  },
  {
    title: "الانتباه الانتقائي الحاسوبي",
    en: "Computational Selective Attention",
    detail:
      "تمثل خرائط Grad-CAM إسقاطًا حسابيًا لوزن التدرجات على المناطق المؤثرة في التنبؤ، ما يتيح مقارنة تركيز النموذج الإحصائي مع ما يبحث عنه المختص.",
  },
  {
    title: "اتخاذ القرار تحت عدم اليقين",
    en: "Decision-Making Under Uncertainty",
    detail:
      "توظيف المعايرة الحرارية والإنتروبيا المطبّعة لتحويل التنبؤ النقطي إلى قرار منضبط بالعتبات يميّز بين التوزيع المركز والتوزيع المتشتّت.",
  },
  {
    title: "التفاعل البشري ضمن الحلقة",
    en: "Human-in-the-Loop",
    detail:
      "تصميم النظام كأداة دعم معرفي شفافة تحيل الحالات الملتبسة أو منخفضة الثقة إلى المختص البشري بدل فرض قرار آلي مغلق.",
  },
] as const;

export function MethodologyPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            المنهجية العلمية وربط العلوم المعرفية الحاسوبية
          </h1>
          <Badge variant="outline">
            <BdiValue>AI315 · CCS Mapping</BdiValue>
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          توصيف دقيق لمراحل خط المعالجة الاثنتي عشرة، وربط مكونات <BdiValue>RetinaCog</BdiValue>{" "}
          بإطار ديفيد مار ومفاهيم العلوم المعرفية الحاسوبية بلغة علمية منضبطة.
        </p>
      </div>

      {/* Anti-anthropomorphism scientific framing note */}
      <div className="flex items-start gap-3 rounded-xl border border-info/30 bg-info-soft p-4 text-xs sm:text-sm text-info-text leading-relaxed">
        <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">ضبط المصطلحات العلمية (تجنّب الأنسنة)</p>
          <p className="mt-1 opacity-95">
            لا «يفكّر» النموذج ولا «يفهم» الصورة ولا «يرى مثل الطبيب»؛ بل ينفّذ عمليات رياضية وإحصائية
            محدّدة لاستخراج الميزات وتقدير توزيعات احتمالية تخضع للتقييم والمعايرة والمراجعة
            البشرية.
          </p>
        </div>
      </div>

      {/* 12-Step Pipeline */}
      <section aria-labelledby="pipeline-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <Layers className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 id="pipeline-heading" className="text-lg font-semibold text-foreground">
            خط المعالجة العلمي (<BdiValue numeric>12</BdiValue> مرحلة)
          </h2>
        </div>

        <ol className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {PIPELINE_STEPS.map((item) => (
            <li key={item.number} className="retinacog-card p-4 sm:p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="accent">
                  المرحلة <BdiValue numeric>{item.number}</BdiValue>
                </Badge>
                <BdiValue className="text-[11px] font-mono text-muted-foreground">
                  {item.en}
                </BdiValue>
              </div>
              <h3 className="text-sm sm:text-base font-semibold text-foreground">{item.title}</h3>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {item.description}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Marr's Three Levels */}
      <section aria-labelledby="marr-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <BrainCircuit className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 id="marr-heading" className="text-lg font-semibold text-foreground">
            إسقاط مستويات ديفيد مار الثلاثة (<BdiValue>Marr&apos;s Levels of Analysis</BdiValue>)
          </h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-3">
          {MARR_LEVELS.map((m) => (
            <Card key={m.en}>
              <CardHeader>
                <Badge variant="outline" className="w-fit">
                  <BdiValue>{m.en}</BdiValue>
                </Badge>
                <CardTitle className="pt-1">{m.level}</CardTitle>
                <CardDescription>{m.question}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs sm:text-sm text-foreground/90 leading-relaxed">{m.mapping}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Core CCS Concepts */}
      <section aria-labelledby="ccs-concepts-heading" className="space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 id="ccs-concepts-heading" className="text-lg font-semibold text-foreground">
            المفاهيم المعرفية الحاسوبية المطبّقة في النظام
          </h2>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {CCS_CONCEPTS.map((concept) => (
            <Card key={concept.en}>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle className="text-base">{concept.title}</CardTitle>
                  <Badge variant="secondary">
                    <BdiValue>{concept.en}</BdiValue>
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  {concept.detail}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <AcademicDisclaimerBanner />
    </div>
  );
}
