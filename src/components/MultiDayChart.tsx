import { useMemo } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, Legend,
} from "recharts";
import { QCRecord } from "@/types";
import { format, parseISO } from "date-fns";

const COLORS = ["#3b82f6", "#ef4444", "#22c55e", "#f97316", "#8b5cf6", "#ec4899", "#06b6d4"];

interface MultiDayChartProps {
  records: QCRecord[];
}

export default function MultiDayChart({ records }: MultiDayChartProps) {
  const { data, dates } = useMemo(() => {
    const groups: Record<string, { sort: string; values: number[] }> = {};

    records.forEach((r) => {
      const raw = (r.date || r.submittedAt || "").slice(0, 10);
      const parsed = raw ? parseISO(raw) : null;
      if (!parsed || isNaN(parsed.getTime())) return; // invalid date would crash format()
      const dateKey = format(parsed, "dd/MM/yy");
      if (!groups[dateKey]) groups[dateKey] = { sort: raw, values: [] };
      (r.readings || []).forEach((reading) => {
        const v = Number(reading?.value);
        if (Number.isFinite(v)) groups[dateKey].values.push(v);
      });
    });

    const dates = Object.keys(groups)
      .filter((d) => groups[d].values.length > 0)
      .sort((a, b) => groups[a].sort.localeCompare(groups[b].sort));
    const maxLen = Math.max(...dates.map((d) => groups[d].values.length), 0);

    const data = Array.from({ length: maxLen }, (_, i) => {
      const point: Record<string, number | null> = { index: i + 1 };
      dates.forEach((date) => {
        point[date] = groups[date].values[i] ?? null;
      });
      return point;
    });

    return { data, dates };
  }, [records]);

  if (dates.length === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground py-8">
        لا توجد بيانات للمقارنة
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-bold text-muted-foreground">مقارنة الأيام</h3>
      <div className="h-[280px] w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
          <XAxis dataKey="index" tick={{ fontSize: 10 }} />
          <YAxis tick={{ fontSize: 10 }} />
          <Tooltip contentStyle={{ fontSize: 12, direction: "rtl" }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {dates.map((date, i) => (
            <Line
              key={date}
              type="monotone"
              dataKey={date}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={dates.length > 15 ? 1 : 2}
              dot={dates.length > 15 ? false : { r: 3 }}
              isAnimationActive={dates.length <= 15}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
      </div>
      <p className="text-center text-[10px] text-muted-foreground">المحور الأفقي: رقم القراءة</p>
    </div>
  );
}
