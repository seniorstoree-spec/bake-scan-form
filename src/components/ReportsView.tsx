import { useState, useMemo } from "react";
import { QCRecord, Product, ReportFilters } from "@/types";
import { format, parseISO } from "date-fns";
import { useSavedReports } from "@/hooks/useSavedReports";
import FilterBar from "./FilterBar";
import ReadingsDetailTable from "./ReadingsDetailTable";
import TimeWeightChart from "./TimeWeightChart";
import MultiDayChart from "./MultiDayChart";
import ShiftComparison from "./ShiftComparison";
import SavedReportsPanel from "./SavedReportsPanel";
import WeeklyExport from "./WeeklyExport";

type ReportTab = "details" | "chart" | "compare" | "shifts";

interface ReportsViewProps {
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

export default function ReportsView({ records, products, stageLabels }: ReportsViewProps) {
  const [filters, setFilters] = useState<ReportFilters>(defaultFilters);
  const [tab, setTab] = useState<ReportTab>("details");
  const { savedReports, saveReport, deleteReport } = useSavedReports();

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
      errorPercent: Math.round((outOfRange / totalReadings) * 100 * 10) / 10,
    };
  }, [filteredRecords]);

  const tabs: { key: ReportTab; label: string }[] = [
    { key: "details", label: "التفاصيل" },
    { key: "chart", label: "الرسم البياني" },
    { key: "compare", label: "مقارنة الأيام" },
    { key: "shifts", label: "الشيفتات" },
  ];

  return (
    <div className="space-y-4">
      <FilterBar filters={filters} products={products} stageLabels={stageLabels} onFilterChange={setFilters} />

      {summary && (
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

      <WeeklyExport records={filteredRecords} products={products} stageLabels={stageLabels} />

      <SavedReportsPanel
        savedReports={savedReports}
        currentFilters={filters}
        onSave={saveReport}
        onLoad={setFilters}
        onDelete={deleteReport}
      />
    </div>
  );
}
