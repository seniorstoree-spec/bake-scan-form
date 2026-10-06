import { useState, useMemo } from "react";
import { QCRecord, Product, ReportFilters } from "@/types";
import { AlertTriangle, CheckCircle2, ClipboardList, TrendingUp, Percent } from "lucide-react";
import { isToday, parseISO, format } from "date-fns";
import FilterBar from "./FilterBar";
import TimeWeightChart from "./TimeWeightChart";
import SmartInsights from "./SmartInsights";
import ErrorHeatmap from "./ErrorHeatmap";

interface DashboardProps {
  records: QCRecord[];
  products: Product[];
  stageLabels: Record<string, string>;
  onNavigateToReports: (filters?: Partial<ReportFilters>) => void;
}

const defaultFilters: ReportFilters = {
  dateFrom: "",
  dateTo: "",
  productId: "",
  stage: "",
  shift: "",
};

export default function Dashboard({ records, products, stageLabels, onNavigateToReports }: DashboardProps) {
  const [filters, setFilters] = useState<ReportFilters>(defaultFilters);
  const [showFilters, setShowFilters] = useState(false);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (filters.productId && r.productId !== filters.productId) return false;
      if (filters.stage && r.stage !== filters.stage) return false;
      if (filters.shift && r.shift !== filters.shift) return false;
      const recordDate = (r.submittedAt || r.date || "").slice(0, 10);
      if (filters.dateFrom && recordDate < filters.dateFrom) return false;
      if (filters.dateTo && recordDate > filters.dateTo) return false;
      return true;
    });
  }, [records, filters]);

  const hasActiveFilters = filters.productId || filters.stage || filters.shift || filters.dateFrom || filters.dateTo;

  const todayStr = format(new Date(), "yyyy-MM-dd");

  // Records of today; if nothing was logged today, fall back to the latest day that has data
  const { dayRecords, dayLabel } = useMemo(() => {
    const dayOf = (r: QCRecord) => {
      try {
        const d = parseISO(r.submittedAt || r.date);
        return isNaN(d.getTime()) ? "" : format(d, "yyyy-MM-dd");
      } catch {
        return "";
      }
    };
    const today = records.filter((r) => dayOf(r) === todayStr);
    if (today.length > 0) return { dayRecords: today, dayLabel: null as string | null };
    const latest = records.map(dayOf).filter(Boolean).sort().pop();
    if (!latest) return { dayRecords: [] as QCRecord[], dayLabel: null as string | null };
    return { dayRecords: records.filter((r) => dayOf(r) === latest), dayLabel: latest };
  }, [records, todayStr]);

  const displayRecords = hasActiveFilters ? filteredRecords : dayRecords;

  const totalReadings = displayRecords.reduce((sum, r) => sum + r.readings.length, 0);
  const outOfRangeReadings = displayRecords.reduce((sum, r) => sum + (isNaN(r.outOfRange) ? 0 : r.outOfRange), 0);
  const withinRangeReadings = totalReadings - outOfRangeReadings;
  const errorPercent = totalReadings > 0 ? Math.round((outOfRangeReadings / totalReadings) * 100 * 10) / 10 : 0;

  const avgWeight = useMemo(() => {
    const allValues = displayRecords.flatMap((r) => r.readings.map((rd) => rd.value)).filter((v) => !isNaN(v) && v != null);
    if (allValues.length === 0) return 0;
    return Math.round((allValues.reduce((a, b) => a + b, 0) / allValues.length) * 100) / 100;
  }, [displayRecords]);

  const alerts = displayRecords.filter((r) => r.outOfRange >= 3);

  const handleCardClick = (type: string) => {
    const base: Partial<ReportFilters> = hasActiveFilters
      ? { ...filters }
      : { dateFrom: dayLabel || todayStr, dateTo: dayLabel || todayStr };

    switch (type) {
      case "operations":
        onNavigateToReports(base);
        break;
      case "out-of-range":
        onNavigateToReports(base);
        break;
      case "error-percent":
        onNavigateToReports(base);
        break;
      case "avg-weight":
        onNavigateToReports(base);
        break;
      case "within-range":
        onNavigateToReports(base);
        break;
      case "total-readings":
        onNavigateToReports(base);
        break;
      default:
        onNavigateToReports(base);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-muted-foreground">
          {hasActiveFilters ? "نتائج الفلترة" : dayLabel ? `آخر يوم مسجل: ${dayLabel}` : "ملخص اليوم"}
        </h2>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="text-xs font-semibold text-accent hover:underline"
        >
          {showFilters ? "إخفاء الفلاتر" : "فلترة"}
        </button>
      </div>

      {showFilters && (
        <FilterBar filters={filters} products={products} stageLabels={stageLabels} onFilterChange={setFilters} />
      )}

      {/* KPI Cards - Clickable */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => handleCardClick("operations")}
          className="rounded-lg border border-border bg-card p-3 text-center transition-all hover:border-accent hover:shadow-md active:scale-95"
        >
          <ClipboardList className="mx-auto h-5 w-5 text-accent" />
          <p className="mt-1 text-xl font-bold text-foreground">{displayRecords.length}</p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">عمليات</p>
        </button>
        <button
          onClick={() => handleCardClick("out-of-range")}
          className="rounded-lg border border-border bg-card p-3 text-center transition-all hover:border-accent hover:shadow-md active:scale-95"
        >
          <AlertTriangle className={`mx-auto h-5 w-5 ${outOfRangeReadings > 0 ? "text-destructive" : "text-success"}`} />
          <p className={`mt-1 text-xl font-bold ${outOfRangeReadings > 0 ? "text-destructive" : "text-foreground"}`}>
            {outOfRangeReadings}
          </p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">خارج الرنج</p>
        </button>
        <button
          onClick={() => handleCardClick("error-percent")}
          className="rounded-lg border border-border bg-card p-3 text-center transition-all hover:border-accent hover:shadow-md active:scale-95"
        >
          <Percent className={`mx-auto h-5 w-5 ${errorPercent > 10 ? "text-destructive" : "text-accent"}`} />
          <p className={`mt-1 text-xl font-bold ${errorPercent > 10 ? "text-destructive" : "text-foreground"}`}>
            {errorPercent}%
          </p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">نسبة الخطأ</p>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => handleCardClick("avg-weight")}
          className="rounded-lg border border-border bg-card p-3 text-center transition-all hover:border-accent hover:shadow-md active:scale-95"
        >
          <TrendingUp className="mx-auto h-5 w-5 text-accent" />
          <p className="mt-1 text-xl font-bold text-foreground">{avgWeight || "–"}</p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">متوسط الوزن</p>
        </button>
        <button
          onClick={() => handleCardClick("within-range")}
          className="rounded-lg border border-border bg-card p-3 text-center transition-all hover:border-accent hover:shadow-md active:scale-95"
        >
          <CheckCircle2 className="mx-auto h-5 w-5 text-success" />
          <p className="mt-1 text-xl font-bold text-foreground">{withinRangeReadings}</p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">ضمن الرنج</p>
        </button>
        <button
          onClick={() => handleCardClick("total-readings")}
          className="rounded-lg border border-border bg-card p-3 text-center transition-all hover:border-accent hover:shadow-md active:scale-95"
        >
          <ClipboardList className="mx-auto h-5 w-5 text-muted-foreground" />
          <p className="mt-1 text-xl font-bold text-foreground">{totalReadings}</p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">إجمالي القراءات</p>
        </button>
      </div>

      {/* Smart Insights */}
      <SmartInsights records={displayRecords} products={products} stageLabels={stageLabels} />

      {/* Chart */}
      {displayRecords.length > 0 && (
        <TimeWeightChart
          records={displayRecords}
          products={products}
          selectedProductId={filters.productId}
          selectedStage={filters.stage}
        />
      )}

      {/* Heatmap */}
      {displayRecords.length > 0 && (
        <ErrorHeatmap records={displayRecords} products={products} />
      )}

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold tracking-wider text-destructive">⚠ تنبيهات الجودة</h3>
          {alerts.map((r) => {
            const product = products.find((p) => p.id === r.productId);
            return (
              <button
                key={r.id}
                onClick={() => onNavigateToReports({ productId: r.productId, stage: r.stage })}
                className="w-full rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-right transition-all hover:border-destructive/50 hover:shadow-md active:scale-[0.98]"
              >
                <p className="text-sm font-semibold text-foreground">
                  {product?.name} – {stageLabels[r.stage] ?? r.stage}
                </p>
                <p className="text-xs text-muted-foreground">
                  {r.outOfRange} خارج الرنج · المتوسط: {r.average}جم · {r.engineer}
                </p>
              </button>
            );
          })}
        </div>
      )}

      {/* Recent Records */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold tracking-wider text-muted-foreground">آخر العمليات</h3>
        {records.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            لا توجد عمليات بعد. سجّل مسودة لتظهر البيانات هنا.
          </p>
        ) : (
          <div className="space-y-2">
            {records.slice(0, 20).map((r) => {
              const product = products.find((p) => p.id === r.productId);
              return (
                <button
                  key={r.id}
                  onClick={() => onNavigateToReports({ productId: r.productId, stage: r.stage })}
                  className="w-full rounded-lg border border-border bg-card p-3 flex items-center justify-between transition-all hover:border-accent/50 hover:shadow-sm active:scale-[0.98]"
                >
                  <div className="text-right">
                    <p className="text-sm font-semibold text-foreground">{product?.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {stageLabels[r.stage] ?? r.stage} · {r.shift} · {r.engineer}
                    </p>
                  </div>
                  <div className="text-left">
                    <p className="text-sm font-bold text-foreground">{r.average}جم</p>
                    <p className={`text-[10px] font-semibold ${r.outOfRange > 0 ? "text-destructive" : "text-success"}`}>
                      {r.outOfRange > 0 ? `${r.outOfRange} خارج` : "مطابق"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
