import { DraftStats as Stats } from "@/types";

interface DraftStatsProps {
  stats: Stats;
}

export default function DraftStatsDisplay({ stats }: DraftStatsProps) {
  if (stats.filledCount === 0) return null;

  return (
    <div className="grid grid-cols-4 gap-2 rounded-lg border border-border bg-card p-3">
      <div className="text-center">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Avg</p>
        <p className="text-sm font-bold text-foreground">{stats.average ?? "–"}</p>
      </div>
      <div className="text-center">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Min</p>
        <p className="text-sm font-bold text-foreground">{stats.min ?? "–"}</p>
      </div>
      <div className="text-center">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Max</p>
        <p className="text-sm font-bold text-foreground">{stats.max ?? "–"}</p>
      </div>
      <div className="text-center">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Out</p>
        <p className={`text-sm font-bold ${stats.outOfRange > 0 ? "text-destructive" : "text-success"}`}>
          {stats.outOfRange}
        </p>
      </div>
    </div>
  );
}
