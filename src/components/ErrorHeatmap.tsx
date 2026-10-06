import { useMemo } from "react";
import { QCRecord, Product } from "@/types";

interface ErrorHeatmapProps {
  records: QCRecord[];
  products: Product[];
}

export default function ErrorHeatmap({ records, products }: ErrorHeatmapProps) {
  const heatmapData = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const hourStats: Record<number, { total: number; errors: number }> = {};
    hours.forEach((h) => { hourStats[h] = { total: 0, errors: 0 }; });

    records.forEach((r) => {
      const range = products.find((p) => p.id === r.productId)?.stages?.[r.stage];
      (r.readings || []).forEach((rd) => {
        const d = new Date(rd?.timestamp as string);
        const v = Number(rd?.value);
        if (isNaN(d.getTime()) || !Number.isFinite(v)) return;
        const h = d.getHours();
        hourStats[h].total++;
        if (range && (v < range.min || v > range.max)) {
          hourStats[h].errors++;
        }
      });
    });

    return hours.map((h) => ({
      hour: h,
      total: hourStats[h].total,
      errors: hourStats[h].errors,
      pct: hourStats[h].total > 0 ? Math.round((hourStats[h].errors / hourStats[h].total) * 100) : 0,
    })).filter((d) => d.total > 0);
  }, [records, products]);

  if (heatmapData.length === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground py-8">
        لا توجد بيانات لعرض الخريطة الحرارية
      </p>
    );
  }

  const maxPct = Math.max(...heatmapData.map((d) => d.pct), 1);

  const getColor = (pct: number) => {
    if (pct === 0) return "bg-success/20";
    const intensity = pct / maxPct;
    if (intensity > 0.7) return "bg-destructive/80 text-destructive-foreground";
    if (intensity > 0.4) return "bg-accent/60 text-accent-foreground";
    return "bg-accent/20";
  };

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold text-muted-foreground">خريطة الأخطاء حسب الساعة</h3>
      <div className="grid grid-cols-6 gap-1.5">
        {heatmapData.map((d) => (
          <div
            key={d.hour}
            className={`rounded-lg p-2 text-center transition-colors ${getColor(d.pct)}`}
            title={`${d.hour}:00 - ${d.errors}/${d.total} (${d.pct}%)`}
          >
            <p className="text-[10px] font-bold">{d.hour}:00</p>
            <p className="text-xs font-bold">{d.pct}%</p>
            <p className="text-[9px] opacity-70">{d.errors}/{d.total}</p>
          </div>
        ))}
      </div>
      <div className="flex justify-center gap-3 text-[10px] text-muted-foreground">
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-success/20 border border-border" /> منخفض</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-accent/40" /> متوسط</span>
        <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-destructive/80" /> مرتفع</span>
      </div>
    </div>
  );
}
