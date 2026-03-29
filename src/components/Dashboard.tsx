import { QCRecord, Product, STAGE_LABELS } from "@/types";
import { AlertTriangle, CheckCircle2, ClipboardList, TrendingUp } from "lucide-react";
import { isToday, parseISO } from "date-fns";

interface DashboardProps {
  records: QCRecord[];
  products: Product[];
}

export default function Dashboard({ records, products }: DashboardProps) {
  const todayRecords = records.filter((r) => {
    try {
      return isToday(parseISO(r.submittedAt));
    } catch {
      return false;
    }
  });

  const totalToday = todayRecords.length;

  // Count per reading, not per record
  const totalReadings = todayRecords.reduce((sum, r) => sum + r.readings.length, 0);
  const outOfRangeReadings = todayRecords.reduce((sum, r) => sum + r.outOfRange, 0);
  const withinRangeReadings = totalReadings - outOfRangeReadings;

  const avgWeight =
    todayRecords.length > 0
      ? Math.round(
          (todayRecords.reduce((a, r) => a + r.average, 0) / todayRecords.length) * 100
        ) / 100
      : 0;

  const alerts = todayRecords.filter((r) => r.outOfRange >= 3);

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <ClipboardList className="mx-auto h-6 w-6 text-accent" />
          <p className="mt-2 text-2xl font-bold text-foreground">{totalToday}</p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">
            عمليات اليوم
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <AlertTriangle className={`mx-auto h-6 w-6 ${outOfRangeReadings > 0 ? "text-destructive" : "text-success"}`} />
          <p className={`mt-2 text-2xl font-bold ${outOfRangeReadings > 0 ? "text-destructive" : "text-foreground"}`}>
            {outOfRangeReadings}
          </p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">
            خارج الرنج
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <TrendingUp className="mx-auto h-6 w-6 text-accent" />
          <p className="mt-2 text-2xl font-bold text-foreground">{avgWeight || "–"}</p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">
            متوسط الوزن (جم)
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <CheckCircle2 className="mx-auto h-6 w-6 text-success" />
          <p className="mt-2 text-2xl font-bold text-foreground">
            {totalToday - outOfRangeToday}
          </p>
          <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">
            ضمن الرنج
          </p>
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold tracking-wider text-destructive">
            ⚠ تنبيهات الجودة
          </h3>
          {alerts.map((r) => {
            const product = products.find((p) => p.id === r.productId);
            return (
              <div
                key={r.id}
                className="rounded-lg border border-destructive/30 bg-destructive/5 p-3"
              >
                <p className="text-sm font-semibold text-foreground">
                  {product?.name} – {STAGE_LABELS[r.stage]}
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
        <h3 className="text-sm font-bold tracking-wider text-muted-foreground">
          آخر العمليات
        </h3>
        {records.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            لا توجد عمليات بعد. سجّل مسودة لتظهر البيانات هنا.
          </p>
        ) : (
          <div className="space-y-2">
            {records.slice(0, 20).map((r) => {
              const product = products.find((p) => p.id === r.productId);
              return (
                <div
                  key={r.id}
                  className="rounded-lg border border-border bg-card p-3 flex items-center justify-between"
                >
                  <div>
                    <p className="text-sm font-semibold text-foreground">
                      {product?.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {STAGE_LABELS[r.stage]} · {r.shift} · {r.engineer}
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
