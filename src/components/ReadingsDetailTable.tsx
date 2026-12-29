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
              <ArrowUpDown className="h-3 w-3 me-1" />
            )}
          </Button>
        ))}
      </div>

      {sorted.map((record) => {
        const product = products.find((p) => p.id === record.productId);
        const isExpanded = expandedId === record.id;
        const range = product?.stages[record.stage];

        // Compute out-of-range readings with deviation info
        const oorReadings = range
          ? record.readings
              .map((r, idx) => {
                const inRange = r.value >= range.min && r.value <= range.max;
                if (inRange) return null;
                const deviation = r.value < range.min ? r.value - range.min : r.value - range.max;
                return { ...r, idx: idx + 1, deviation };
              })
              .filter((r): r is NonNullable<typeof r> => r !== null)
          : [];

        return (
          <div key={record.id} className="rounded-lg border border-border bg-card overflow-hidden">
            <button
              onClick={() => setExpandedId(isExpanded ? null : record.id)}
              className="w-full flex items-center justify-between p-3 text-end"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground truncate">
                  {product?.name} – {stageLabels[record.stage] ?? record.stage}
                </p>
                <p className="text-xs text-muted-foreground">
                  {format(parseISO(record.date), "dd/MM/yyyy")} · {record.shift} · {record.engineer}
                </p>
                <p className="text-[10px] text-muted-foreground/80">
                  سُجّل: {format(new Date(record.submittedAt), "dd/MM/yyyy HH:mm")}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="text-start">
                  <span className="text-xs font-bold text-foreground">{record.average}جم</span>
                  {record.outOfRange > 0 ? (
                    <TooltipProvider delayDuration={100}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span
                            onClick={(e) => e.stopPropagation()}
                            className="block text-[10px] font-bold text-destructive underline decoration-dotted cursor-help"
                          >
                            {record.outOfRange} خارج
                          </span>
                        </TooltipTrigger>
                        <TooltipContent
                          side="left"
                          align="start"
                          className="max-w-[320px] p-0 bg-card border-2 border-destructive/40 text-foreground shadow-xl"
                        >
                          <div className="px-3 py-2 border-b border-border bg-destructive/10 flex items-center gap-1.5">
                            <AlertTriangle className="h-3.5 w-3.5 text-destructive" />
                            <span className="text-xs font-bold text-destructive">
                              {record.outOfRange} قراءة خارج النطاق
                            </span>
                          </div>
                          <div className="px-3 py-2 space-y-1.5 text-[11px]">
                            <div className="grid grid-cols-2 gap-1.5 pb-2 border-b border-border">
                              <div className="flex items-center gap-1">
                                <Calendar className="h-3 w-3 text-muted-foreground" />
                                <span className="text-muted-foreground">التاريخ:</span>
                                <span className="font-semibold">{format(parseISO(record.date), "dd/MM/yyyy")}</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <span className="text-muted-foreground">الوردية:</span>
                                <span className="font-semibold">{record.shift}</span>
                              </div>
                              <div className="flex items-center gap-1 col-span-2">
                                <User className="h-3 w-3 text-muted-foreground" />
                                <span className="text-muted-foreground">المهندس:</span>
                                <span className="font-semibold">{record.engineer || "—"}</span>
                              </div>
                              {range && (
                                <div className="col-span-2 text-muted-foreground">
                                  النطاق المسموح: <span className="font-semibold text-foreground">{range.min} – {range.max} جم</span>
                                </div>
                              )}
                            </div>
                            <div className="max-h-[200px] overflow-y-auto space-y-1">
                              {oorReadings.map((r) => {
                                const t = new Date(r.timestamp);
                                const timeStr = isNaN(t.getTime()) ? "—" : format(t, "hh:mm:ss a");
                                const dev = r.deviation;
                                return (
                                  <div
                                    key={r.idx}
                                    className="flex items-center justify-between gap-2 rounded bg-destructive/5 border border-destructive/20 px-2 py-1"
                                  >
                                    <span className="text-muted-foreground shrink-0">#{r.idx}</span>
                                    <span className="font-mono font-bold text-destructive">{r.value} جم</span>
                                    <span className="font-mono text-[10px] text-destructive/80">
                                      ({dev > 0 ? "+" : ""}{Math.round(dev * 100) / 100})
                                    </span>
                                    <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                                      <Clock className="h-2.5 w-2.5" />
                                      {timeStr}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  ) : (
                    <span className="block text-[10px] font-bold text-success">مطابق</span>
                  )}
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
                        <th className="py-1.5 text-end text-muted-foreground font-semibold">#</th>
                        <th className="py-1.5 text-end text-muted-foreground font-semibold">القيمة</th>
                        <th className="py-1.5 text-end text-muted-foreground font-semibold">الوقت</th>
                        <th className="py-1.5 text-end text-muted-foreground font-semibold">الحالة</th>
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
