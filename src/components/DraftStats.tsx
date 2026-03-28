import { DraftStats as Stats } from "@/types";

interface DraftStatsProps {
  stats: Stats;
}

export default function DraftStatsDisplay({ stats }: DraftStatsProps) {
  if (stats.filledCount === 0) return null;

  return (
    <div className="grid grid-cols-4 gap-2 rounded-lg border border-border bg-card p-3">
      <div className="text-center">
        <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">المتوسط</p>
        <p className="text-sm font-bold text-foreground">{stats.average ?? "–"}</p>
      </div>
      <div className="text-center">
        <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">الأقل</p>
        <p className="text-sm font-bold text-foreground">{stats.min ?? "–"}</p>
      </div>
      <div className="text-center">
        <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">الأعلى</p>
        <p className="text-sm font-bold text-foreground">{stats.max ?? "–"}</p>
      </div>
      <div className="text-center">
        <p className="text-[10px] font-semibold tracking-wider text-muted-foreground">خارج</p>
        <p className={`text-sm font-bold ${stats.outOfRange > 0 ? "text-destructive" : "text-success"}`}>
          {stats.outOfRange}
        </p>
      </div>
    </div>
  );
}
