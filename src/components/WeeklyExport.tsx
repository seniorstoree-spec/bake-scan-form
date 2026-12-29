import { QCRecord, Product } from "@/types";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";
import { format, parseISO } from "date-fns";
import { toast } from "sonner";

interface WeeklyExportProps {
  records: QCRecord[];
  products: Product[];
  stageLabels: Record<string, string>;
}

export default function WeeklyExport({ records, products, stageLabels }: WeeklyExportProps) {
  const exportExcel = async () => {
    if (records.length === 0) {
      toast.error("لا توجد بيانات للتصدير");
      return;
    }

    const rows = records.map((r) => {
      const product = products.find((p) => p.id === r.productId);
      return {
        الصنف: product?.name ?? "غير معروف",
        المرحلة: stageLabels[r.stage] ?? r.stage,
        الشيفت: r.shift,
        التاريخ: format(parseISO(r.date), "dd/MM/yyyy"),
        المهندس: r.engineer,
        المتوسط: r.average,
        الأدنى: r.min,
        الأقصى: r.max,
        "خارج الرنج": r.outOfRange,
        ...Object.fromEntries(
          r.readings.map((rd, i) => [`ق${i + 1}`, rd.value])
        ),
      };
    });

    // xlsx is a large library; it is fetched only when the export button is used.
    const XLSX = await import("xlsx");
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "تقرير الجودة");
    XLSX.writeFile(wb, `تقرير_الجودة_${format(new Date(), "yyyy-MM-dd")}.xlsx`);
    toast.success("تم تصدير الملف");
  };

  const exportPDF = () => {
    if (records.length === 0) {
      toast.error("لا توجد بيانات للتصدير");
      return;
    }

    const printContent = records.map((r) => {
      const product = products.find((p) => p.id === r.productId);
      const readingsHtml = r.readings
        .map((rd, i) => {
          const date = new Date(rd.timestamp);
          const timeStr = isNaN(date.getTime()) ? "—" : format(date, "hh:mm a");
          return `<tr><td>${i + 1}</td><td>${rd.value} جم</td><td>${timeStr}</td></tr>`;
        })
        .join("");

      return `
        <div style="page-break-inside:avoid;margin-bottom:20px;border:1px solid #ddd;padding:12px;border-radius:8px">
          <h3 style="margin:0 0 8px">${product?.name} – ${stageLabels[r.stage] ?? r.stage}</h3>
          <p style="font-size:12px;color:#666;margin:0 0 8px">${format(parseISO(r.date), "dd/MM/yyyy")} · ${r.shift} · ${r.engineer}</p>
          <p style="font-size:12px;margin:0 0 8px">المتوسط: ${r.average} | الأدنى: ${r.min} | الأقصى: ${r.max} | خارج الرنج: ${r.outOfRange}</p>
          <table style="width:100%;border-collapse:collapse;font-size:11px">
            <thead><tr style="background:#f5f5f5"><th style="border:1px solid #ddd;padding:4px">#</th><th style="border:1px solid #ddd;padding:4px">القيمة</th><th style="border:1px solid #ddd;padding:4px">الوقت</th></tr></thead>
            <tbody>${readingsHtml}</tbody>
          </table>
        </div>`;
    }).join("");

    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("يرجى السماح بالنوافذ المنبثقة");
      return;
    }

    printWindow.document.write(`
      <html dir="rtl"><head><title>تقرير الجودة</title>
      <style>body{font-family:Arial,sans-serif;padding:20px}
      h2{text-align:center}table td,table th{text-align:right;padding:4px;border:1px solid #ddd}</style>
      </head><body>
      <h2>تقرير جودة الإنتاج – ${format(new Date(), "dd/MM/yyyy")}</h2>
      ${printContent}
      </body></html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <div className="flex gap-2">
      <Button onClick={exportExcel} variant="outline" className="flex-1 h-10 text-sm">
        <Download className="h-4 w-4 ms-1" />
        Excel
      </Button>
      <Button onClick={exportPDF} variant="outline" className="flex-1 h-10 text-sm">
        <Download className="h-4 w-4 ms-1" />
        PDF
      </Button>
    </div>
  );
}
