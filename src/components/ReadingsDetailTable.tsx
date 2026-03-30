import { QCRecord, Product } from "@/types";
import { format, parseISO } from "date-fns";
import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

interface ReadingsDetailTableProps {
  records: QCRecord[];
  products: Product[];
  stageLabels: Record<string, string>;
}

export default function ReadingsDetailTable({ records, products, stageLabels }: ReadingsDetailTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (records.length === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground py-8">
        لا توجد سجلات مطابقة
      </p>
    );
  }

  return (
    <div className="space-y-2">
      {records.map((record) => {
        const product = products.find((p) => p.id === record.productId);
        const isExpanded = expandedId === record.id;
        const range = product?.stages[record.stage];

        return (
          <div key={record.id} className="rounded-lg border border-border bg-card overflow-hidden">
            <button
              onClick={() => setExpandedId(isExpanded ? null : record.id)}
              className="w-full flex items-center justify-between p-3 text-right"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground truncate">
                  {product?.name} – {stageLabels[record.stage] ?? record.stage}
                </p>
                <p className="text-xs text-muted-foreground">
                  {format(parseISO(record.date), "dd/MM/yyyy")} · {record.shift} · {record.engineer}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`text-xs font-bold ${record.outOfRange > 0 ? "text-destructive" : "text-success"}`}>
                  {record.outOfRange > 0 ? `${record.outOfRange} خارج` : "مطابق"}
                </span>
                {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </div>
            </button>

            {isExpanded && (
              <div className="border-t border-border p-3 space-y-3">
                <div className="grid grid-cols-4 gap-2 text-center">
                  <div>
                    <p className="text-[10px] text-muted-foreground">المتوسط</p>
                    <p className="text-sm font-bold text-foreground">{record.average}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">الأقل</p>
                    <p className="text-sm font-bold text-foreground">{record.min}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">الأعلى</p>
                    <p className="text-sm font-bold text-foreground">{record.max}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-muted-foreground">خارج</p>
                    <p className={`text-sm font-bold ${record.outOfRange > 0 ? "text-destructive" : "text-success"}`}>
                      {record.outOfRange}
                    </p>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="py-1.5 text-right text-muted-foreground font-semibold">#</th>
                        <th className="py-1.5 text-right text-muted-foreground font-semibold">القيمة</th>
                        <th className="py-1.5 text-right text-muted-foreground font-semibold">الوقت</th>
                        <th className="py-1.5 text-right text-muted-foreground font-semibold">الحالة</th>
                      </tr>
                    </thead>
                    <tbody>
                      {record.readings.map((reading, i) => {
                        const inRange = range
                          ? reading.value >= range.min && reading.value <= range.max
                          : true;
                        const date = new Date(reading.timestamp);
                        const timeStr = isNaN(date.getTime()) ? "—" : format(date, "hh:mm:ss a");
                        return (
                          <tr key={i} className="border-b border-border/50">
                            <td className="py-1.5 text-muted-foreground">{i + 1}</td>
                            <td className="py-1.5 font-mono font-semibold">{reading.value} جم</td>
                            <td className="py-1.5 text-muted-foreground">{timeStr}</td>
                            <td className="py-1.5">
                              <span
                                className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                  inRange
                                    ? "bg-success/10 text-success"
                                    : "bg-destructive/10 text-destructive"
                                }`}
                              >
                                {inRange ? "ضمن" : "خارج"}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
