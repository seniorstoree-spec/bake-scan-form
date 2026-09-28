import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import ReactMarkdownLite from "./MarkdownLite";
import { History, ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export interface AIAnalysisRow {
  id: string;
  product_name: string;
  date_from: string | null;
  date_to: string | null;
  deviations_count: number;
  result: string;
  analyzed_by: string | null;
  created_at: string;
}

export function useAIAnalyses() {
  const [items, setItems] = useState<AIAnalysisRow[]>([]);
  const load = useCallback(async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any)
      .from("ai_analyses")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    setItems((data as AIAnalysisRow[]) || []);
  }, []);
  useEffect(() => {
    load();
  }, [load]);
  return { items, reload: load };
}

export default function AIAnalysisHistory({
  items,
  reload,
  canDelete,
}: {
  items: AIAnalysisRow[];
  reload: () => void;
  canDelete: boolean;
}) {
  const [open, setOpen] = useState<string | null>(null);

  const remove = async (id: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any).from("ai_analyses").delete().eq("id", id);
    if (error) toast.error("تعذر الحذف");
    else reload();
  };

  return (
    <div className="space-y-2 border-t border-border pt-3">
      <div className="flex items-center gap-2">
        <History className="h-4 w-4 text-accent" />
        <h4 className="text-xs font-bold text-foreground">سجل التحليلات السابقة ({items.length})</h4>
      </div>
      {items.length === 0 && <p className="text-[11px] text-muted-foreground">لا توجد تحليلات محفوظة بعد.</p>}
      {items.map((a) => (
        <div key={a.id} className="rounded-md border border-border bg-background">
          <button
            className="flex w-full items-center justify-between gap-2 p-2 text-right"
            onClick={() => setOpen(open === a.id ? null : a.id)}
          >
            <div className="space-y-0.5">
              <p className="text-xs font-bold text-foreground">{a.product_name}</p>
              <p className="text-[10px] text-muted-foreground">
                الفترة: {a.date_from || "البداية"} ← {a.date_to || "اليوم"} · انحرافات: {a.deviations_count}
              </p>
              <p className="text-[10px] text-muted-foreground">
                تاريخ التحليل: {new Date(a.created_at).toLocaleString("ar-EG")}
                {a.analyzed_by ? ` · ${a.analyzed_by}` : ""}
              </p>
            </div>
            {open === a.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>
          {open === a.id && (
            <div className="border-t border-border p-3 text-xs leading-relaxed">
              <ReactMarkdownLite text={a.result} />
              {canDelete && (
                <Button variant="ghost" size="sm" className="mt-2 h-7 text-xs text-destructive" onClick={() => remove(a.id)}>
                  <Trash2 className="h-3 w-3 ml-1" /> حذف
                </Button>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
