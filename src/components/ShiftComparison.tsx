import { useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import { QCRecord, Product, STAGE_LABELS } from "@/types";

interface ShiftComparisonProps {
  records: QCRecord[];
  products: Product[];
}

interface ShiftStats {
  totalReadings: number;
  average: number;
  min: number;
  max: number;
  outOfRange: number;
}

function calcShiftStats(records: QCRecord[]): ShiftStats | null {
  const allValues = records.flatMap((r) => r.readings.map((rd) => rd.value));
  if (allValues.length === 0) return null;
  return {
    totalReadings: allValues.length,
    average: Math.round((allValues.reduce((a, b) => a + b, 0) / allValues.length) * 100) / 100,
    min: Math.min(...allValues),
    max: Math.max(...allValues),
    outOfRange: records.reduce((sum, r) => sum + r.outOfRange, 0),
  };
}

export default function ShiftComparison({ records }: ShiftComparisonProps) {
  const { morning, evening, chartData } = useMemo(() => {
    const morningRecs = records.filter((r) => r.shift === "صباحي");
    const eveningRecs = records.filter((r) => r.shift === "مسائي");
    const morning = calcShiftStats(morningRecs);
    const evening = calcShiftStats(eveningRecs);

    const chartData = [
      {
        metric: "المتوسط",
        صباحي: morning?.average ?? 0,
        مسائي: evening?.average ?? 0,
      },
      {
        metric: "خارج الرنج",
        صباحي: morning?.outOfRange ?? 0,
        مسائي: evening?.outOfRange ?? 0,
      },
      {
        metric: "إجمالي القراءات",
        صباحي: morning?.totalReadings ?? 0,
        مسائي: evening?.totalReadings ?? 0,
      },
    ];

    return { morning, evening, chartData };
  }, [records]);

  if (!morning && !evening) {
    return (
      <p className="text-center text-sm text-muted-foreground py-8">
        لا توجد بيانات للمقارنة
      </p>
    );
  }

  const renderCard = (label: string, stats: ShiftStats | null) => (
    <div className="rounded-lg border border-border bg-card p-3 space-y-2">
      <h4 className="text-xs font-bold text-accent text-center">{label}</h4>
      {stats ? (
        <div className="grid grid-cols-2 gap-2 text-center">
          <div>
            <p className="text-[10px] text-muted-foreground">المتوسط</p>
            <p className="text-sm font-bold text-foreground">{stats.average}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">القراءات</p>
            <p className="text-sm font-bold text-foreground">{stats.totalReadings}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">أدنى / أقصى</p>
            <p className="text-sm font-bold text-foreground">{stats.min} – {stats.max}</p>
          </div>
          <div>
            <p className="text-[10px] text-muted-foreground">خارج الرنج</p>
            <p className={`text-sm font-bold ${stats.outOfRange > 0 ? "text-destructive" : "text-success"}`}>
              {stats.outOfRange}
            </p>
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground text-center">لا توجد بيانات</p>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-bold text-muted-foreground">مقارنة الشيفتات</h3>

      <div className="grid grid-cols-2 gap-3">
        {renderCard("صباحي ☀️", morning)}
        {renderCard("مسائي 🌙", evening)}
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={chartData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
          <XAxis dataKey="metric" tick={{ fontSize: 10 }} />
          <YAxis tick={{ fontSize: 10 }} />
          <Tooltip contentStyle={{ fontSize: 12, direction: "rtl" }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          <Bar dataKey="صباحي" fill="#f59e0b" radius={[4, 4, 0, 0]} />
          <Bar dataKey="مسائي" fill="#6366f1" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
