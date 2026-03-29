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
    const groups: Record<string, number[]> = {};

    records.forEach((r) => {
      const dateKey = format(parseISO(r.date), "dd/MM");
      if (!groups[dateKey]) groups[dateKey] = [];
      r.readings.forEach((reading) => {
        groups[dateKey].push(reading.value);
      });
    });

    const dates = Object.keys(groups);
    const maxLen = Math.max(...dates.map((d) => groups[d].length), 0);

    const data = Array.from({ length: maxLen }, (_, i) => {
      const point: Record<string, any> = { index: i + 1 };
      dates.forEach((date) => {
        point[date] = groups[date][i] ?? null;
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
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
          <XAxis dataKey="index" tick={{ fontSize: 10 }} label={{ value: "رقم القراءة", fontSize: 10, position: "bottom" }} />
          <YAxis tick={{ fontSize: 10 }} />
          <Tooltip contentStyle={{ fontSize: 12, direction: "rtl" }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {dates.map((date, i) => (
            <Line
              key={date}
              type="monotone"
              dataKey={date}
              stroke={COLORS[i % COLORS.length]}
              strokeWidth={2}
              dot={{ r: 3 }}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
