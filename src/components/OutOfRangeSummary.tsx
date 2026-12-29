import { useMemo } from "react";
import { QCRecord, Product } from "@/types";

interface Props {
  records: QCRecord[];
  products: Product[];
}

/** Groups out-of-range readings by reading number (Reading 1..12) */
export function computeOutOfRangeByReading(records: QCRecord[], products: Product[]) {
  const counts = new Map<number, number>();
  records.forEach((r) => {
    const product = products.find((p) => p.id === r.productId);
    const range = product?.stages?.[r.stage];
    if (!range) return;
    r.readings.forEach((rd, i) => {
      const v = rd?.value;
      if (v == null || isNaN(v)) return;
      if (v < range.min || v > range.max) {
        counts.set(i + 1, (counts.get(i + 1) || 0) + 1);
      }
    });
  });
  return Array.from(counts.entries())
    .map(([reading, count]) => ({ reading, count }))
    .sort((a, b) => b.count - a.count || a.reading - b.reading);
}

export default function OutOfRangeSummary({ records, products }: Props) {
  const rows = useMemo(() => computeOutOfRangeByReading(records, products), [records, products]);
  const total = rows.reduce((s, r) => s + r.count, 0);
  const maxCount = rows.length ? Math.max(...rows.map((r) => r.count)) : 0;

  if (rows.length === 0) return null;

  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-bold text-foreground">تجميع الانحرافات حسب رقم القراءة</h3>
        <span className="text-[10px] font-semibold text-destructive">الإجمالي: {total}</span>
      </div>
      <div className="space-y-1.5">
        {rows.map((r) => (
          <div key={r.reading} className="flex items-center gap-2">
            <span className="w-16 shrink-0 text-[11px] font-semibold text-muted-foreground">
              قراءة {r.reading}
            </span>
            <div className="h-2.5 flex-1 rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-destructive"
                style={{ width: `${maxCount ? (r.count / maxCount) * 100 : 0}%` }}
              />
            </div>
            <span className="w-8 shrink-0 text-start text-[11px] font-bold text-foreground">{r.count}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
