import { useState, useMemo } from "react";
import { QCRecord, Product, ReportFilters } from "@/types";
import { AlertTriangle, CheckCircle2, ClipboardList, TrendingUp, Percent } from "lucide-react";
import { isToday, parseISO } from "date-fns";
import FilterBar from "./FilterBar";
import TimeWeightChart from "./TimeWeightChart";

interface DashboardProps {
  records: QCRecord[];
  products: Product[];
  stageLabels: Record<string, string>;
}

const defaultFilters: ReportFilters = {
  dateFrom: "",
  dateTo: "",
  productId: "",
  stage: "",
  shift: "",
};

export default function Dashboard({ records, products, stageLabels }: DashboardProps) {
  const [filters, setFilters] = useState<ReportFilters>(defaultFilters);
  const [showFilters, setShowFilters] = useState(false);

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (filters.productId && r.productId !== filters.productId) return false;
      if (filters.stage && r.stage !== filters.stage) return false;
      if (filters.shift && r.shift !== filters.shift) return false;
      if (filters.dateFrom) {
        const recordDate = r.date.slice(0, 10);
        if (recordDate < filters.dateFrom) return false;
      }
      if (filters.dateTo) {
        const recordDate = r.date.slice(0, 10);
        if (recordDate > filters.dateTo) return false;
      }
      return true;
    });
  }, [records, filters]);

  const hasActiveFilters = filters.productId || filters.stage || filters.shift || filters.dateFrom || filters.dateTo;

  const displayRecords = hasActiveFilters ? filteredRecords : records.filter((r) => {
    try {
      return isToday(parseISO(r.submittedAt));
    } catch {
      return false;
    }
  });

  const totalReadings = displayRecords.reduce((sum, r) => sum + r.readings.length, 0);
  const outOfRangeReadings = displayRecords.reduce((sum, r) => sum + r.outOfRange, 0);
  const withinRangeReadings = totalReadings - outOfRangeReadings;
  const errorPercent = totalReadings > 0 ? Math.round((outOfRangeReadings / totalReadings) * 100 * 10) / 10 : 0;

  const avgWeight = useMemo(() => {
    const validAvgs = displayRecords.map((r) => r.average).filter((v) => !isNaN(v) && v != null);
    if (validAvgs.length === 0) return 0;
    return Math.round((validAvgs.reduce((a, b) => a + b, 0) / validAvgs.length) * 100) / 100;
  }, [displayRecords]);

  const alerts = displayRecords.filter((r) => r.outOfRange >= 3);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-muted-foreground">
          {hasActiveFilters ? "نتائج الفلترة" : "ملخص اليوم"}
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

      {/* KPI Cards */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-border bg-card p-3 text-center">
          <ClipboardList className="mx-auto h-5 w-5 text-accent" />
          <p className="mt-1 text-xl font-bold text-foreground">{displayRecords.length}</p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">عمليات</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3 text-center">
          <AlertTriangle className={`mx-auto h-5 w-5 ${outOfRangeReadings > 0 ? "text-destructive" : "text-success"}`} />
          <p className={`mt-1 text-xl font-bold ${outOfRangeReadings > 0 ? "text-destructive" : "text-foreground"}`}>
            {outOfRangeReadings}
          </p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">خارج الرنج</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3 text-center">
          <Percent className={`mx-auto h-5 w-5 ${errorPercent > 10 ? "text-destructive" : "text-accent"}`} />
          <p className={`mt-1 text-xl font-bold ${errorPercent > 10 ? "text-destructive" : "text-foreground"}`}>
            {errorPercent}%
          </p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">نسبة الخطأ</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-border bg-card p-3 text-center">
          <TrendingUp className="mx-auto h-5 w-5 text-accent" />
          <p className="mt-1 text-xl font-bold text-foreground">{avgWeight || "–"}</p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">متوسط الوزن</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3 text-center">
          <CheckCircle2 className="mx-auto h-5 w-5 text-success" />
          <p className="mt-1 text-xl font-bold text-foreground">{withinRangeReadings}</p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">ضمن الرنج</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-3 text-center">
          <ClipboardList className="mx-auto h-5 w-5 text-muted-foreground" />
          <p className="mt-1 text-xl font-bold text-foreground">{totalReadings}</p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">إجمالي القراءات</p>
        </div>
      </div>

      {/* Chart */}
      {displayRecords.length > 0 && (
        <TimeWeightChart
          records={displayRecords}
          products={products}
          selectedProductId={filters.productId}
          selectedStage={filters.stage}
        />
      )}

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold tracking-wider text-destructive">⚠ تنبيهات الجودة</h3>
          {alerts.map((r) => {
            const product = products.find((p) => p.id === r.productId);
            return (
              <div key={r.id} className="rounded-lg border border-destructive/30 bg-destructive/5 p-3">
                <p className="text-sm font-semibold text-foreground">
                  {product?.name} – {stageLabels[r.stage] ?? r.stage}
                </p>
                <p className="text-xs text-muted-foreground">
                  {r.outOfRange} خارج الرنج · المتوسط: {r.average}جم · {r.engineer}
                </p>
              </div>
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
                <div key={r.id} className="rounded-lg border border-border bg-card p-3 flex items-center justify-between">
                  <div>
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
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
