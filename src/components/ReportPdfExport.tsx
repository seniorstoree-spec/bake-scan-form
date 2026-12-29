import { QCRecord, Product, ReportFilters } from "@/types";
import { format, parseISO } from "date-fns";
import { Button } from "@/components/ui/button";
import { FileDown } from "lucide-react";
import { toast } from "sonner";
import { computeOutOfRangeByReading } from "./OutOfRangeSummary";

interface Props {
  records: QCRecord[];
  products: Product[];
  stageLabels: Record<string, string>;
  filters: ReportFilters;
}

const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c] as string));

export default function ReportPdfExport({ records, products, stageLabels, filters }: Props) {
  // The report is dated by the production day, exactly like the table on screen.
  const displayDate = (value: string) => {
    if (!value) return "";
    const d = parseISO(value.slice(0, 10));
    return isNaN(d.getTime()) ? value.slice(0, 10) : format(d, "dd/MM/yyyy");
  };
  // Keep when the record was actually typed, as its own column.
  const entryTime = (value: string) => {
    if (!value) return "";
    const d = new Date(value);
    return isNaN(d.getTime()) ? "" : format(d, "dd/MM/yyyy HH:mm");
  };

  const exportPdf = () => {
    if (records.length === 0) {
      toast.error("لا توجد بيانات للتصدير");
      return;
    }

    const deviations = computeOutOfRangeByReading(records, products);
    const totalReadings = records.reduce((s, r) => s + r.readings.length, 0);
    const totalOut = records.reduce((s, r) => s + (isNaN(r.outOfRange) ? 0 : r.outOfRange), 0);

    const rows = records
      .map((r) => {
        const product = products.find((p) => p.id === r.productId);
        return `<tr>
          <td>${esc(product?.name || r.productId)}</td>
          <td>${esc(stageLabels[r.stage] || r.stage)}</td>
          <td>${esc(displayDate(r.date))}</td>
          <td>${esc(entryTime(r.submittedAt))}</td>
          <td>${esc(r.shift)}</td>
          <td>${esc(r.engineer)}</td>
          <td>${esc(r.average)}</td>
          <td>${esc(r.min)}</td>
          <td>${esc(r.max)}</td>
          <td style="color:${r.outOfRange > 0 ? "#b91c1c" : "#15803d"};font-weight:700">${esc(r.outOfRange)}</td>
        </tr>`;
      })
      .join("");

    const devRows = deviations
      .map((d) => `<tr><td>قراءة ${d.reading}</td><td style="font-weight:700">${d.count}</td></tr>`)
      .join("");

    const filterLine = [
      filters.dateFrom && `من ${displayDate(filters.dateFrom)}`,
      filters.dateTo && `إلى ${displayDate(filters.dateTo)}`,
      filters.productId && `الصنف: ${products.find((p) => p.id === filters.productId)?.name || ""}`,
      filters.stage && `المرحلة: ${stageLabels[filters.stage] || filters.stage}`,
      filters.shift && `الوردية: ${filters.shift}`,
    ]
      .filter(Boolean)
      .join(" — ");

    const html = `<!doctype html><html dir="rtl" lang="ar"><head><meta charset="utf-8">
<title>تقرير مراقبة الجودة</title>
<style>
  body{font-family:"Cairo","Segoe UI",Tahoma,sans-serif;padding:24px;color:#0f172a}
  h1{font-size:20px;margin:0 0 4px}
  .meta{font-size:12px;color:#475569;margin-bottom:16px}
  .cards{display:flex;gap:8px;margin-bottom:16px}
  .card{flex:1;border:1px solid #e2e8f0;border-radius:8px;padding:8px;text-align:center}
  .card span{display:block;font-size:11px;color:#64748b}
  .card b{font-size:16px}
  table{width:100%;border-collapse:collapse;margin-bottom:20px;font-size:11px}
  th,td{border:1px solid #cbd5e1;padding:5px 6px;text-align:center}
  th{background:#0f172a;color:#fff}
  h2{font-size:14px;margin:12px 0 6px}
  @media print{body{padding:0}}
</style></head><body>
<h1>تقرير مراقبة الجودة</h1>
<div class="meta">${esc(filterLine || "كل السجلات")} — تاريخ الطباعة: ${new Date().toLocaleString("ar-EG")}</div>
<div class="cards">
  <div class="card"><span>عدد العمليات</span><b>${records.length}</b></div>
  <div class="card"><span>إجمالي القراءات</span><b>${totalReadings}</b></div>
  <div class="card"><span>خارج الرنج</span><b>${totalOut}</b></div>
</div>
${devRows ? `<h2>تجميع الانحرافات حسب رقم القراءة</h2><table><thead><tr><th>القراءة</th><th>عدد الانحرافات</th></tr></thead><tbody>${devRows}</tbody></table>` : ""}
<h2>تفاصيل السجلات</h2>
<table><thead><tr><th>الصنف</th><th>المرحلة</th><th>تاريخ الإنتاج</th><th>وقت التسجيل</th><th>الوردية</th><th>المهندس</th><th>المتوسط</th><th>الأدنى</th><th>الأعلى</th><th>خارج الرنج</th></tr></thead><tbody>${rows}</tbody></table>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script>
</body></html>`;

    const win = window.open("", "_blank");
    if (!win) {
      toast.error("اسمح بالنوافذ المنبثقة لتصدير PDF");
      return;
    }
    win.document.write(html);
    win.document.close();
  };

  return (
    <Button onClick={exportPdf} variant="outline" className="w-full gap-2">
      <FileDown className="h-4 w-4" />
      تصدير التقرير PDF
    </Button>
  );
}
