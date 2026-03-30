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

export default function TimeWeightChart({
  records, products, selectedProductId, selectedStage,
}: TimeWeightChartProps) {
  const { data, range } = useMemo(() => {
    let range: { min: number; max: number } | null = null;

    if (selectedProductId && selectedStage) {
      const product = products.find((p) => p.id === selectedProductId);
      const sr = product?.stages[selectedStage as keyof typeof product.stages];
      if (sr) range = sr;
    }

    const points: { time: number; timeLabel: string; value: number; status: string }[] = [];

    records.forEach((record) => {
      const product = products.find((p) => p.id === record.productId);
      const recRange = product?.stages[record.stage];

      record.readings.forEach((reading) => {
        const date = new Date(reading.timestamp);
        if (isNaN(date.getTime())) return;
        let status = "in-range";
        if (recRange) {
          if (reading.value < recRange.min) status = "below";
          else if (reading.value > recRange.max) status = "above";
        }
        points.push({
          time: date.getTime(),
          timeLabel: format(date, "HH:mm"),
          value: reading.value,
          status,
        });
      });
    });

    points.sort((a, b) => a.time - b.time);
    return { data: points, range };
  }, [records, products, selectedProductId, selectedStage]);

  if (data.length === 0) {
    return (
      <p className="text-center text-sm text-muted-foreground py-8">
        لا توجد بيانات لعرض الرسم البياني
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-bold text-muted-foreground">الوزن × الزمن</h3>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
          <XAxis dataKey="timeLabel" tick={{ fontSize: 10 }} />
          <YAxis tick={{ fontSize: 10 }} />
          <Tooltip
            contentStyle={{ fontSize: 12, direction: "rtl" }}
            formatter={(value: number) => [`${value} جم`, "القيمة"]}
            labelFormatter={(label) => `الوقت: ${label}`}
          />
          <Line
            type="monotone"
            dataKey="value"
            stroke="#3b82f6"
            strokeWidth={2}
            dot={(props: any) => {
              const { cx, cy, payload } = props;
              const colors: Record<string, string> = {
                "in-range": "#22c55e",
                below: "#ef4444",
                above: "#f97316",
              };
              return (
                <circle
                  key={`dot-${props.index}`}
                  cx={cx}
                  cy={cy}
                  r={4}
                  fill={colors[payload.status] || "#22c55e"}
                  stroke="white"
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
                stroke="#ef4444"
                strokeDasharray="5 5"
                label={{ value: `أدنى: ${range.min}`, fontSize: 10, fill: "#ef4444", position: "left" }}
              />
              <ReferenceLine
                y={range.max}
                stroke="#f97316"
                strokeDasharray="5 5"
                label={{ value: `أقصى: ${range.max}`, fontSize: 10, fill: "#f97316", position: "left" }}
              />
            </>
          )}
        </LineChart>
      </ResponsiveContainer>
      <div className="flex justify-center gap-4 text-[10px]">
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-green-500" /> ضمن الرنج
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-red-500" /> أقل من الحد
        </span>
        <span className="flex items-center gap-1">
          <span className="h-2 w-2 rounded-full bg-orange-500" /> أعلى من الحد
        </span>
      </div>
    </div>
  );
}
