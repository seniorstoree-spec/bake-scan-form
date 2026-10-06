import { useMemo } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ReferenceLine, ResponsiveContainer,
} from "recharts";
import { QCRecord, Product } from "@/types";
import { format } from "date-fns";

interface TimeWeightChartProps {
  records: QCRecord[];
  products: Product[];
  selectedProductId?: string;
  selectedStage?: string;
}

const STATUS_COLORS: Record<string, string> = {
  "in-range": "hsl(var(--success))",
  below: "hsl(var(--destructive))",
  above: "hsl(var(--accent))",
};

export default function TimeWeightChart({
  records, products, selectedProductId, selectedStage,
}: TimeWeightChartProps) {
  const { data, range, multiDay } = useMemo(() => {
    let range: { min: number; max: number } | null = null;

    if (selectedProductId && selectedStage) {
      const product = products.find((p) => p.id === selectedProductId);
      const sr = product?.stages?.[selectedStage];
      if (sr && Number.isFinite(sr.min) && Number.isFinite(sr.max)) range = sr;
    }

    const points: { time: number; value: number; status: string }[] = [];

    records.forEach((record) => {
      const product = products.find((p) => p.id === record.productId);
      const recRange = product?.stages?.[record.stage];

      (record.readings || []).forEach((reading) => {
        const value = Number(reading?.value);
        const date = new Date(reading?.timestamp as string);
        if (!Number.isFinite(value) || isNaN(date.getTime())) return;
        let status = "in-range";
        if (recRange) {
          if (value < recRange.min) status = "below";
          else if (value > recRange.max) status = "above";
        }
        points.push({ time: date.getTime(), value, status });
      });
    });

    points.sort((a, b) => a.time - b.time);
    const multiDay =
      points.length > 1 &&
      format(points[0].time, "yyyy-MM-dd") !== format(points[points.length - 1].time, "yyyy-MM-dd");
    return { data: points, range, multiDay };
  }, [records, products, selectedProductId, selectedStage]);

  if (data.length === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground py-8">
        لا توجد بيانات لعرض الرسم البياني
      </p>
    );
  }

  const large = data.length > 300;
  const tickFmt = (t: number) => format(t, multiDay ? "dd/MM HH:mm" : "HH:mm");

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-bold text-muted-foreground">الوزن × الزمن</h3>
      <div className="h-[280px] w-full" dir="ltr">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
            <XAxis
              dataKey="time"
              type="number"
              scale="time"
              domain={["dataMin", "dataMax"]}
              tickFormatter={tickFmt}
              tick={{ fontSize: 10 }}
              minTickGap={24}
            />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip
              contentStyle={{ fontSize: 12, direction: "rtl" }}
              formatter={(value: number) => [`${value} جم`, "القيمة"]}
              labelFormatter={(label: number) => `الوقت: ${format(label, "yyyy-MM-dd HH:mm")}`}
            />
            <Line
              type="monotone"
              dataKey="value"
              stroke="hsl(var(--primary))"
              strokeWidth={large ? 1 : 2}
              isAnimationActive={!large}
              dot={(props: any) => {
                const { cx, cy, payload, index } = props;
                if (cx == null || cy == null) return <g key={`dot-${index}`} />;
                // For large datasets, draw only out-of-range dots so deviations stay visible
                if (large && payload.status === "in-range") return <g key={`dot-${index}`} />;
                return (
                  <circle
                    key={`dot-${index}`}
                    cx={cx}
                    cy={cy}
                    r={large ? 3 : 4}
                    fill={STATUS_COLORS[payload.status] || STATUS_COLORS["in-range"]}
                    stroke="hsl(var(--card))"
                    strokeWidth={1}
                  />
                );
              }}
              activeDot={{ r: 6 }}
            />
            {range && (
              <>
                <ReferenceLine
                  y={range.min}
                  stroke="hsl(var(--destructive))"
                  strokeDasharray="5 5"
                  label={{ value: `أدنى: ${range.min}`, fontSize: 10, fill: "hsl(var(--destructive))", position: "insideLeft" }}
                />
                <ReferenceLine
                  y={range.max}
                  stroke="hsl(var(--accent))"
                  strokeDasharray="5 5"
                  label={{ value: `أقصى: ${range.max}`, fontSize: 10, fill: "hsl(var(--accent))", position: "insideLeft" }}
                />
              </>
            )}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <div className="flex justify-center gap-4 text-[10px]">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-success" /> ضمن الرنج
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-destructive" /> أقل من الحد
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-accent" /> أعلى من الحد
        </span>
      </div>
    </div>
  );
}
