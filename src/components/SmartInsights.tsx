import { useMemo } from "react";
import { QCRecord, Product } from "@/types";
import { AlertTriangle, TrendingDown } from "lucide-react";

interface SmartInsightsProps {
  records: QCRecord[];
  products: Product[];
  stageLabels: Record<string, string>;
}

interface Insight {
  type: "critical" | "warning";
  message: string;
}

export default function SmartInsights({ records, products, stageLabels }: SmartInsightsProps) {
  const insights = useMemo<Insight[]>(() => {
    if (records.length === 0) return [];
    const result: Insight[] = [];

    // Worst product
    const byProduct: Record<string, { total: number; out: number }> = {};
    records.forEach((r) => {
      if (!byProduct[r.productId]) byProduct[r.productId] = { total: 0, out: 0 };
      byProduct[r.productId].total += r.readings.length;
      byProduct[r.productId].out += r.outOfRange;
    });
    let worstProduct = { id: "", pct: 0 };
    for (const [id, v] of Object.entries(byProduct)) {
      const pct = v.total > 0 ? (v.out / v.total) * 100 : 0;
      if (pct > worstProduct.pct) worstProduct = { id, pct };
    }
    if (worstProduct.pct > 0) {
      const name = products.find((p) => p.id === worstProduct.id)?.name ?? "غير معروف";
      result.push({
        type: worstProduct.pct > 20 ? "critical" : "warning",
        message: `⚠️ الصنف "${name}" فيه ${Math.round(worstProduct.pct)}% أخطاء`,
      });
    }

    // Worst stage
    const byStage: Record<string, { total: number; out: number }> = {};
    records.forEach((r) => {
      if (!byStage[r.stage]) byStage[r.stage] = { total: 0, out: 0 };
      byStage[r.stage].total += r.readings.length;
      byStage[r.stage].out += r.outOfRange;
    });
    let worstStage = { name: "", pct: 0 };
    for (const [name, v] of Object.entries(byStage)) {
      const pct = v.total > 0 ? (v.out / v.total) * 100 : 0;
      if (pct > worstStage.pct) worstStage = { name, pct };
    }
    if (worstStage.pct > 0) {
      const label = stageLabels[worstStage.name] ?? worstStage.name;
      result.push({
        type: worstStage.pct > 20 ? "critical" : "warning",
        message: `⚠️ مرحلة "${label}" فيها ${Math.round(worstStage.pct)}% أخطاء`,
      });
    }

    // Worst shift
    const byShift: Record<string, { total: number; out: number }> = {};
    records.forEach((r) => {
      if (!byShift[r.shift]) byShift[r.shift] = { total: 0, out: 0 };
      byShift[r.shift].total += r.readings.length;
      byShift[r.shift].out += r.outOfRange;
    });
    let worstShift = { name: "", pct: 0 };
    for (const [name, v] of Object.entries(byShift)) {
      const pct = v.total > 0 ? (v.out / v.total) * 100 : 0;
      if (pct > worstShift.pct) worstShift = { name, pct };
    }
    if (worstShift.pct > 0 && Object.keys(byShift).length > 1) {
      result.push({
        type: worstShift.pct > 20 ? "critical" : "warning",
        message: `⚠️ شيفت "${worstShift.name}" فيه ${Math.round(worstShift.pct)}% أخطاء`,
      });
    }

    // Worst hour
    const byHour: Record<number, { total: number; out: number }> = {};
    records.forEach((r) => {
      const range = products.find((p) => p.id === r.productId)?.stages[r.stage];
      r.readings.forEach((rd) => {
        const d = new Date(rd.timestamp);
        if (isNaN(d.getTime())) return;
        const h = d.getHours();
        if (!byHour[h]) byHour[h] = { total: 0, out: 0 };
        byHour[h].total++;
        if (range && (rd.value < range.min || rd.value > range.max)) {
          byHour[h].out++;
        }
      });
    });
    let worstHour = { hour: -1, pct: 0 };
    for (const [h, v] of Object.entries(byHour)) {
      const pct = v.total > 0 ? (v.out / v.total) * 100 : 0;
      if (pct > worstHour.pct) worstHour = { hour: Number(h), pct };
    }
    if (worstHour.pct > 10 && worstHour.hour >= 0) {
      result.push({
        type: "warning",
        message: `⏰ أعلى نسبة أخطاء في الساعة ${worstHour.hour}:00 (${Math.round(worstHour.pct)}%)`,
      });
    }

    return result;
  }, [records, products, stageLabels]);

  if (insights.length === 0) return null;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <TrendingDown className="h-4 w-4 text-destructive" />
        <h3 className="text-sm font-bold text-muted-foreground">تحليلات ذكية</h3>
      </div>
      {insights.map((insight, i) => (
        <div
          key={i}
          className={`rounded-lg border p-3 text-sm font-semibold ${
            insight.type === "critical"
              ? "border-destructive/40 bg-destructive/10 text-destructive"
              : "border-accent/40 bg-accent/10 text-accent-foreground"
          }`}
        >
          {insight.message}
        </div>
      ))}
    </div>
  );
}
