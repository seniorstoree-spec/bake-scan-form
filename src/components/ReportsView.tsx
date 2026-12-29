import { useState, useMemo } from "react";
import { QCRecord, Product, ReportFilters } from "@/types";
import { useSavedReports } from "@/hooks/useSavedReports";
import { RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import FilterBar from "./FilterBar";
import ReadingsDetailTable from "./ReadingsDetailTable";
import TimeWeightChart from "./TimeWeightChart";
import MultiDayChart from "./MultiDayChart";
import ShiftComparison from "./ShiftComparison";
import SavedReportsPanel from "./SavedReportsPanel";
import WeeklyExport from "./WeeklyExport";
import ErrorHeatmap from "./ErrorHeatmap";
import OutOfRangeSummary from "./OutOfRangeSummary";
import ReportPdfExport from "./ReportPdfExport";
import AIDeviationAnalysis from "./AIDeviationAnalysis";

type ReportTab = "details" | "chart" | "compare" | "shifts" | "heatmap";

interface ReportsViewProps {
  records: QCRecord[];
  products: Product[];
  stageLabels: Record<string, string>;
  filters: ReportFilters;
  onFilterChange: (filters: ReportFilters) => void;
  loading?: boolean;
}

const defaultFilters: ReportFilters = {
  dateFrom: "",
  dateTo: "",
  productId: "",
  stage: "",
  shift: "",
};

export default function ReportsView({ records, products, stageLabels, filters, onFilterChange, loading = false }: ReportsViewProps) {
  const [tab, setTab] = useState<ReportTab>("details");
  const { savedReports, saveReport, deleteReport } = useSavedReports();

  const hasActiveFilters = filters.productId || filters.stage || filters.shift || filters.dateFrom || filters.dateTo;

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (filters.productId && r.productId !== filters.productId) return false;
      if (filters.stage && r.stage !== filters.stage) return false;
      if (filters.shift && r.shift !== filters.shift) return false;
      // Filter on the production date the report prints, not on when it was typed.
      const refDate = (r.date || r.submittedAt || "").slice(0, 10);
      if (filters.dateFrom && refDate < filters.dateFrom) return false;
      if (filters.dateTo && refDate > filters.dateTo) return false;
      return true;
    });
  }, [records, filters]);

  const dataDateRange = useMemo(() => {
    if (records.length === 0) return null;
    const dates = records.map((r) => (r.date || r.submittedAt || "").slice(0, 10)).filter(Boolean).sort();
    return { min: dates[0], max: dates[dates.length - 1] };
  }, [records]);

  const summary = useMemo(() => {
    const allValues = filteredRecords.flatMap((r) => r.readings.map((rd) => rd.value)).filter((v) => !isNaN(v) && v != null);
    const totalReadings = allValues.length;
    const outOfRange = filteredRecords.reduce((sum, r) => sum + (isNaN(r.outOfRange) ? 0 : r.outOfRange), 0);
    if (totalReadings === 0) return null;
    return {
      totalRecords: filteredRecords.length,
      totalReadings,
      average: Math.round((allValues.reduce((a, b) => a + b, 0) / totalReadings) * 100) / 100,
      min: Math.min(...allValues),
      max: Math.max(...allValues),
      outOfRange,
      withinRange: totalReadings - outOfRange,
      errorPercent: Math.round((outOfRange / totalReadings) * 100 * 10) / 10,
    };
  }, [filteredRecords]);

  const tabs: { key: ReportTab; label: string }[] = [
    { key: "details", label: "التفاصيل" },
    { key: "chart", label: "الرسم البياني" },
    { key: "compare", label: "مقارنة الأيام" },
    { key: "shifts", label: "الشيفتات" },
    { key: "heatmap", label: "خريطة حرارية" },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-muted-foreground">التقارير</h2>
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onFilterChange(defaultFilters)}
            className="h-8 text-xs text-muted-foreground hover:text-destructive"
          >
            <RotateCcw className="h-3.5 w-3.5 ms-1" />
            مسح الفلاتر
          </Button>
        )}
      </div>

      <FilterBar filters={filters} products={products} stageLabels={stageLabels} onFilterChange={onFilterChange} />

      {summary && (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-border bg-card p-2.5 text-center">
              <p className="text-[10px] text-muted-foreground font-semibold">المتوسط</p>
              <p className="text-lg font-bold text-foreground">{summary.average}</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-2.5 text-center">
              <p className="text-[10px] text-muted-foreground font-semibold">خارج الرنج</p>
              <p className={`text-lg font-bold ${summary.outOfRange > 0 ? "text-destructive" : "text-success"}`}>
                {summary.outOfRange}
              </p>
            </div>
            <div className="rounded-lg border border-border bg-card p-2.5 text-center">
              <p className="text-[10px] text-muted-foreground font-semibold">نسبة الخطأ</p>
              <p className={`text-lg font-bold ${summary.errorPercent > 10 ? "text-destructive" : "text-foreground"}`}>
                {summary.errorPercent}%
              </p>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div className="rounded-lg border border-border bg-card p-2.5 text-center">
              <p className="text-[10px] text-muted-foreground font-semibold">إجمالي القراءات</p>
              <p className="text-lg font-bold text-foreground">{summary.totalReadings}</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-2.5 text-center">
              <p className="text-[10px] text-muted-foreground font-semibold">ضمن الرنج</p>
              <p className="text-lg font-bold text-success">{summary.withinRange}</p>
            </div>
            <div className="rounded-lg border border-border bg-card p-2.5 text-center">
              <p className="text-[10px] text-muted-foreground font-semibold">عدد العمليات</p>
              <p className="text-lg font-bold text-foreground">{summary.totalRecords}</p>
            </div>
          </div>
        </div>
      )}

      <div className="flex rounded-lg border border-border overflow-hidden">
        {tabs.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`flex-1 py-2 text-xs font-semibold transition-colors ${
              tab === t.key
                ? "bg-accent text-accent-foreground"
                : "bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && (
        <div className="rounded-lg border border-border bg-card p-6 text-center text-sm text-muted-foreground">
          جاري تحميل السجلات...
        </div>
      )}

      {!loading && filteredRecords.length === 0 && records.length > 0 && hasActiveFilters && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 space-y-2 dark:bg-amber-950/30 dark:text-amber-200 dark:border-amber-800">
          <p className="font-semibold">لا توجد سجلات تطابق الفلاتر الحالية.</p>
          {dataDateRange && (
            <p>
              البيانات المتاحة في النظام: <span className="font-bold">{dataDateRange.min}</span> حتى{" "}
              <span className="font-bold">{dataDateRange.max}</span> ({records.length} سجل).
            </p>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => onFilterChange(defaultFilters)}
            className="h-7 text-xs"
          >
            <RotateCcw className="h-3 w-3 ms-1" />
            مسح الفلاتر
          </Button>
        </div>
      )}

      {tab === "details" && (
        <ReadingsDetailTable records={filteredRecords} products={products} stageLabels={stageLabels} />
      )}

      {tab === "chart" && (
        <TimeWeightChart
          records={filteredRecords}
          products={products}
          selectedProductId={filters.productId}
          selectedStage={filters.stage}
        />
      )}

      {tab === "compare" && <MultiDayChart records={filteredRecords} />}

      {tab === "shifts" && (
        <ShiftComparison records={filteredRecords} products={products} />
      )}

      {tab === "heatmap" && (
        <ErrorHeatmap records={filteredRecords} products={products} />
      )}

      <OutOfRangeSummary records={filteredRecords} products={products} />

      <AIDeviationAnalysis records={records} products={products} stageLabels={stageLabels} />

      <ReportPdfExport records={filteredRecords} products={products} stageLabels={stageLabels} filters={filters} />

      <WeeklyExport records={filteredRecords} products={products} stageLabels={stageLabels} />

      <SavedReportsPanel
        savedReports={savedReports}
        currentFilters={filters}
        onSave={saveReport}
        onLoad={onFilterChange}
        onDelete={deleteReport}
      />
    </div>
  );
}
