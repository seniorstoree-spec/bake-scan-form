import { Draft, Product } from "@/types";
import { getDraftStats } from "@/hooks/useDrafts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface DraftListProps {
  drafts: Draft[];
  products: Product[];
  stageLabels: Record<string, string>;
  activeDraftId: string | null;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function DraftList({ drafts, products, stageLabels, activeDraftId, onSelect, onDelete }: DraftListProps) {
  if (drafts.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border p-6 text-center">
        <p className="text-sm text-muted-foreground">لا توجد مسودات</p>
        <p className="text-xs text-muted-foreground mt-1">أنشئ عملية جديدة أعلاه</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {drafts.map((draft) => {
        const product = products.find((p) => p.id === draft.productId);
        const stats = getDraftStats(draft, products);
        const isActive = draft.id === activeDraftId;

        return (
          <div
            key={draft.id}
            onClick={() => onSelect(draft.id)}
            role="button"
            tabIndex={0}
            className={cn(
              "w-full rounded-lg border p-3 text-right transition-colors cursor-pointer",
              isActive
                ? "border-accent bg-accent/10"
                : "border-border bg-card hover:border-accent/50"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground">
                  {product?.name ?? "غير معروف"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {stageLabels[draft.stage] ?? draft.stage} · {stats.filledCount}/12
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <Badge
                  variant={draft.status === "completed" ? "default" : "secondary"}
                  className="text-[10px]"
                >
                  {draft.status === "completed" ? "مكتمل" : "قيد التنفيذ"}
                </Badge>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(draft.id);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
