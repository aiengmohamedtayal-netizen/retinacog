import { BookOpen, Code2, Database, Scale, Users } from "lucide-react";
import { AcademicDisclaimerBanner } from "@/components/common/AcademicDisclaimerBanner";
import { BdiValue } from "@/components/common/BdiValue";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { MODEL_CONFIG } from "@/config/model";

const TEAM_PLACEHOLDERS = Array.from({ length: 10 }, (_, idx) => {
  const num = String(idx + 1).padStart(2, "0");
  return {
    slot: `عضو الفريق ${num}`,
    namePlaceholder: "[الاسم الكامل — يُستكمل قبل التسليم]",
    idPlaceholder: `[ID-${num}]`,
    rolePlaceholder: "[الدور الأكاديمي / المساهمة]",
  };
});

const TECH_SUMMARY = [
  { area: "واجهة المستخدم", stack: "React 19 + TypeScript (Strict) + Vite" },
  { area: "التصميم والوصول", stack: "Tailwind CSS v4 + Radix UI + Vaul + WCAG 2.2 AA" },
  { area: "الحالة والرسوم", stack: "TanStack Query + Recharts + Sonner" },
  { area: "النموذج المرجعي", stack: "PyTorch EfficientNet-B0 + Temperature Scaling + Grad-CAM" },
  { area: "الخادم المستقبلي", stack: "Python FastAPI (/health, /api/v1/model, /api/v1/analyze)" },
  { area: "الاختبارات", stack: "Vitest + React Testing Library + Playwright" },
] as const;

const ETHICAL_LIMITATIONS = [
  "النظام أداة أكاديمية تجريبية فقط ولم يخضع لأي اعتماد أو تجارب سريرية رسمية.",
  "أداء النموذج يتأثر بشكل ملموس بالانزياح المجالي (Domain Shift) عند تغيّر أجهزة التصوير أو ظروف الإضاءة.",
  "تُعرض خرائط Grad-CAM كمؤشر تفسيري حسابي للمناطق المؤثرة في القرار وليس كتحديد طبي مؤكد للآفات.",
  "لا تُخزَّن صور المستخدمين بشكل دائم في الواجهة ولا تُحفظ داخل localStorage، ولا توجد سجلات مرضى في هذه المرحلة.",
  "يظل القرار الطبي حصرًا بيد اختصاصي طب وجراحة العيون، ولا يُقصد من النظام استبدال التقييم البشري.",
] as const;

export function AboutPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            عن مشروع <BdiValue>{MODEL_CONFIG.productName}</BdiValue>
          </h1>
          <Badge variant="outline">
            <BdiValue>{MODEL_CONFIG.courseTitle}</BdiValue>
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          نطاق المشروع الأكاديمي، الأهداف التعليمية، بيانات الفريق (خانات مخصصة قبل التسليم)،
          القيود الأخلاقية، وإقرارات مجموعات البيانات.
        </p>
      </div>

      {/* Academic Context & Objective */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>السياق الأكاديمي وهدف المشروع</span>
            </CardTitle>
            <CardDescription>
              مشروع تطبيقي ضمن مقرر <BdiValue>{MODEL_CONFIG.courseTitle}</BdiValue>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground leading-relaxed">
            <p>
              يهدف مشروع <BdiValue>RetinaCog</BdiValue> إلى بناء تجربة بحثية متكاملة تُظهر كيف يمكن
              لنظام رؤية حاسوبية في المجال الطبي الأكاديمي أن يجمع بين التصنيف الآلي، معايرة
              الاحتمالات، قياس عدم اليقين، والتفسير البصري ضمن واجهة تحترم الإشراف البشري.
            </p>
            <p>
              تقتصر المرحلة السادسة الحالية على تطوير الواجهة الأمامية الكاملة مع طبقة محاكاة
              محدّدة وقابلة للاستبدال، تمهيدًا لربطها بخدمة <BdiValue>FastAPI</BdiValue> في المرحلة
              التالية دون إعادة كتابة مكونات العرض.
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Code2 className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>ملخص البنية التقنية</span>
            </CardTitle>
            <CardDescription>
              معمارية معيارية بسيطة تعتمد فصل طبقة الخدمة عن طبقة العرض.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-2.5 sm:grid-cols-2 text-xs sm:text-sm">
              {TECH_SUMMARY.map((item) => (
                <div
                  key={item.area}
                  className="rounded-xl border border-border-subtle bg-surface p-3"
                >
                  <dt className="text-[11px] font-medium text-muted-foreground">{item.area}</dt>
                  <dd className="mt-1 font-semibold text-foreground">
                    <BdiValue>{item.stack}</BdiValue>
                  </dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>

      {/* Team Placeholders (Max 10, strictly placeholders, no invented names) */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5 text-primary" aria-hidden="true" />
                <span>فريق العمل الأكاديمي (خانات مخصصة)</span>
              </CardTitle>
              <CardDescription>
                خانات نائبة بحد أقصى <BdiValue numeric>10</BdiValue> أعضاء تُملأ بالأسماء والأرقام
                الجامعية الرسمية قبل التسليم النهائي.
              </CardDescription>
            </div>
            <Badge variant="outline">حد أقصى 10 أعضاء</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto rounded-xl border border-border">
            <table className="w-full min-w-[540px] border-collapse text-right text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-border bg-surface text-muted-foreground">
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">الخانة</th>
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">الاسم</th>
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">الرقم الجامعي</th>
                  <th scope="col" className="px-3.5 py-2.5 font-semibold">الدور في المشروع</th>
                </tr>
              </thead>
              <tbody>
                {TEAM_PLACEHOLDERS.map((member) => (
                  <tr
                    key={member.slot}
                    className="border-b border-border-subtle last:border-b-0 odd:bg-card even:bg-surface-subtle/50"
                  >
                    <td className="px-3.5 py-2.5 font-semibold text-foreground">{member.slot}</td>
                    <td className="px-3.5 py-2.5 text-muted-foreground">{member.namePlaceholder}</td>
                    <td className="px-3.5 py-2.5 font-mono text-xs text-muted-foreground">
                      <BdiValue>{member.idPlaceholder}</BdiValue>
                    </td>
                    <td className="px-3.5 py-2.5 text-muted-foreground">{member.rolePlaceholder}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Ethical Limitations & Dataset Acknowledgements */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-warning-text" aria-hidden="true" />
              <span>القيود الأخلاقية والخصوصية</span>
            </CardTitle>
            <CardDescription>ضوابط الاستخدام المسؤول للذكاء الاصطناعي في السياق الطبي الأكاديمي.</CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5 text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {ETHICAL_LIMITATIONS.map((item, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-warning"
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>إقرارات مجموعات البيانات</span>
            </CardTitle>
            <CardDescription>الاعتراف العلمي بمصادر البيانات البحثية العامة المستخدمة في مراحل التدريب والتقييم.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs sm:text-sm text-muted-foreground leading-relaxed">
            <div className="rounded-xl border border-border-subtle bg-surface p-3.5 space-y-1">
              <p className="font-semibold text-foreground">مجموعات التدريب والتحقق الداخلي</p>
              <p>
                تُستخدم مجموعات صور قاع العين القياسية المصنّفة أكاديميًا لاعتلال الشبكية السكري
                (مثل مجموعات التحديات البحثية العامة) حصريًا لأغراض التدريب والتقييم الأكاديمي وفق
                شروطها البحثية.
              </p>
            </div>
            <div className="rounded-xl border border-border-subtle bg-surface p-3.5 space-y-1">
              <p className="font-semibold text-foreground">
                مجموعة الاختبار الخارجي (<BdiValue>IDRiD</BdiValue>)
              </p>
              <p>
                استُخدمت مجموعة <BdiValue>Indian Diabetic Retinopathy Image Dataset (IDRiD)</BdiValue>{" "}
                لقياس قابلية التعميم خارج النطاق وتوثيق أثر الانزياح المجالي. لا تحتوي الواجهة
                الأمامية الحالية على أي صور مرضى حقيقية وتعتمد صورًا اصطناعية نائبة فقط في وضع
                العرض التجريبي.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <AcademicDisclaimerBanner />
    </div>
  );
}
