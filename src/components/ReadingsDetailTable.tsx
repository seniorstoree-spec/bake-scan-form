import { QCRecord, Product } from "@/types";
import { format, parseISO } from "date-fns";
import { useState } from "react";
import { ChevronDown, ChevronUp, ArrowUpDown, AlertTriangle, User, Clock, Calendar } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface ReadingsDetailTableProps {
  records: QCRecord[];
  products: Product[];
  stageLabels: Record<string, string>;
}

type SortKey = "date" | "average" | "outOfRange" | "product";
type SortDir = "asc" | "desc";

export default function ReadingsDetailTable({ records, products, stageLabels }: ReadingsDetailTableProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [sortKey, setSortKey] = useState<SortKey>("date");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const sorted = [...records].sort((a, b) => {
    let cmp = 0;
    switch (sortKey) {
      case "date":
        cmp = new Date(a.submittedAt).getTime() - new Date(b.submittedAt).getTime();
        break;
      case "average":
        cmp = (a.average || 0) - (b.average || 0);
        break;
      case "outOfRange":
        cmp = (a.outOfRange || 0) - (b.outOfRange || 0);
        break;
      case "product": {
        const nameA = products.find((p) => p.id === a.productId)?.name ?? "";
        const nameB = products.find((p) => p.id === b.productId)?.name ?? "";
        cmp = nameA.localeCompare(nameB, "ar");
        break;
      }
    }
    return sortDir === "asc" ? cmp : -cmp;
  });

  if (records.length === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground py-8">
        لا توجد سجلات مطابقة
      </p>
    );
  }

  const sortButtons: { key: SortKey; label: string }[] = [
    { key: "date", label: "التاريخ" },
    { key: "product", label: "الصنف" },
    { key: "average", label: "المتوسط" },
    { key: "outOfRange", label: "الأخطاء" },
  ];

  return (
    <div className="space-y-2">
      {/* Sort bar */}
      <div className="flex gap-1 overflow-x-auto pb-1">
        {sortButtons.map((s) => (
          <Button
            key={s.key}
            variant={sortKey === s.key ? "default" : "outline"}
            size="sm"
            onClick={() => toggleSort(s.key)}
            className="h-7 text-[10px] shrink-0"
          >
            {s.label}
            {sortKey === s.key && (
              <ArrowUpDown className="h-3 w-3 mr-1" />
            )}
          </Button>
        ))}
      </div>

      {sorted.map((record) => {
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
                <div className="text-left">
                  <span className="text-xs font-bold text-foreground">{record.average}جم</span>
                  <span className={`block text-[10px] font-bold ${record.outOfRange > 0 ? "text-destructive" : "text-success"}`}>
                    {record.outOfRange > 0 ? `${record.outOfRange} خارج` : "مطابق"}
                  </span>
                </div>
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
