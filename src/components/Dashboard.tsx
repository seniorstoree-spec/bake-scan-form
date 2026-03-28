import { Record, STAGE_LABELS } from "@/types";
import { getProduct } from "@/data/products";
import { AlertTriangle, CheckCircle2, ClipboardList, TrendingUp } from "lucide-react";
import { format, isToday, parseISO } from "date-fns";

interface DashboardProps {
  records: Record[];
}

export default function Dashboard({ records }: DashboardProps) {
  const todayRecords = records.filter((r) => {
    try {
      return isToday(parseISO(r.submittedAt));
    } catch {
      return false;
    }
  });

  const totalToday = todayRecords.length;
  const outOfRangeToday = todayRecords.filter((r) => r.outOfRange > 0).length;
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
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Records Today
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <AlertTriangle className={`mx-auto h-6 w-6 ${outOfRangeToday > 0 ? "text-destructive" : "text-success"}`} />
          <p className={`mt-2 text-2xl font-bold ${outOfRangeToday > 0 ? "text-destructive" : "text-foreground"}`}>
            {outOfRangeToday}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Out of Range
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <TrendingUp className="mx-auto h-6 w-6 text-accent" />
          <p className="mt-2 text-2xl font-bold text-foreground">{avgWeight || "–"}</p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Avg Weight (g)
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-4 text-center">
          <CheckCircle2 className="mx-auto h-6 w-6 text-success" />
          <p className="mt-2 text-2xl font-bold text-foreground">
            {totalToday - outOfRangeToday}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            All in Range
          </p>
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-bold uppercase tracking-wider text-destructive">
            ⚠ Batch Alerts
          </h3>
          {alerts.map((r) => {
            const product = getProduct(r.productId);
            return (
              <div
                key={r.id}
                className="rounded-lg border border-destructive/30 bg-destructive/5 p-3"
              >
                <p className="text-sm font-semibold text-foreground">
                  {product?.name} – {STAGE_LABELS[r.stage]}
                </p>
                <p className="text-xs text-muted-foreground">
                  {r.outOfRange} out of range · Avg: {r.average}g · {r.engineer}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Recent Records */}
      <div className="space-y-2">
        <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Recent Records
        </h3>
        {records.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">
            No records yet. Submit a draft to see data here.
          </p>
        ) : (
          <div className="space-y-2">
            {records.slice(0, 20).map((r) => {
              const product = getProduct(r.productId);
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
                  <div className="text-right">
                    <p className="text-sm font-bold text-foreground">{r.average}g</p>
                    <p className={`text-[10px] font-semibold ${r.outOfRange > 0 ? "text-destructive" : "text-success"}`}>
                      {r.outOfRange > 0 ? `${r.outOfRange} out` : "All OK"}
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
