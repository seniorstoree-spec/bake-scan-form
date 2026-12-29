import { useMemo, useRef, useState } from "react";
import ReactMarkdownLite from "./MarkdownLite";
import { QCRecord, Product } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sparkles, Loader2, Square } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import AIAnalysisHistory, { useAIAnalyses } from "./AIAnalysisHistory";
import { useTeamMember } from "@/hooks/useTeamMember";

interface Props {
  records: QCRecord[];
  products: Product[];
  stageLabels: Record<string, string>;
}

export default function AIDeviationAnalysis({ records, products, stageLabels }: Props) {
  const [productId, setProductId] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [result, setResult] = useState("");
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const { items, reload } = useAIAnalyses();
  const { member, isDeveloper } = useTeamMember();

  const deviations = useMemo(() => {
    const list: Record<string, unknown>[] = [];
    records.forEach((r) => {
      if (productId && r.productId !== productId) return;
      const d = (r.date || r.submittedAt || "").slice(0, 10);
      if (dateFrom && d < dateFrom) return;
      if (dateTo && d > dateTo) return;
      const product = products.find((p) => p.id === r.productId);
      const range = product?.stages?.[r.stage];
      if (!range) return;
      r.readings.forEach((rd, i) => {
        const v = rd?.value;
        if (v == null || isNaN(v)) return;
        if (v < range.min || v > range.max) {
          list.push({
            product: product?.name,
            stage: stageLabels[r.stage] || r.stage,
            reading: i + 1,
            value: v,
            min: range.min,
            max: range.max,
            deviation: +(v < range.min ? v - range.min : v - range.max).toFixed(2),
            time: rd.timestamp,
            date: d,
            shift: r.shift,
            engineer: r.engineer,
          });
        }
      });
    });
    return list;
  }, [records, products, stageLabels, productId, dateFrom, dateTo]);

  const analyze = async () => {
    if (deviations.length === 0) {
      toast.error("لا توجد انحرافات في الاختيار الحالي");
      return;
    }
    setLoading(true);
    setResult("");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const { data: s } = await supabase.auth.getSession();
      const url = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analyze-deviations`;
      const resp = await fetch(url, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
          Authorization: `Bearer ${s.session?.access_token ?? ""}`,
        },
        body: JSON.stringify({
          summary: {
            product: products.find((p) => p.id === productId)?.name || "كل الأصناف",
            period: { from: dateFrom || "البداية", to: dateTo || "اليوم" },
            totalDeviations: deviations.length,
            deviations: deviations.slice(0, 400),
          },
        }),
      });
      if (!resp.ok || !resp.body) {
        const j = await resp.json().catch(() => ({}));
        throw new Error(j.error || "تعذر إجراء التحليل");
      }
      const reader = resp.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let text = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() || "";
        for (const line of lines) {
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          try {
            const ev = JSON.parse(payload);
            if (ev.type === "response.output_text.delta" && ev.delta) {
              text += ev.delta;
              setResult(text);
            } else if (ev.type === "error" || ev.type === "response.failed") {
              throw new Error(ev.error?.message || ev.response?.error?.message || "فشل التحليل");
            }
          } catch (e) {
            if (e instanceof SyntaxError) continue;
            throw e;
          }
        }
      }
      if (!text) throw new Error("لم يُرجع النموذج أي نتيجة");
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error: saveErr } = await (supabase as any).from("ai_analyses").insert({
        product_id: productId || null,
        product_name: products.find((p) => p.id === productId)?.name || "كل الأصناف",
        date_from: dateFrom || null,
        date_to: dateTo || null,
        deviations_count: deviations.length,
        result: text,
        analyzed_by: member?.name ?? null,
      });
      if (saveErr) toast.error("تم التحليل لكن تعذر حفظه في السجل");
      else { toast.success("تم حفظ التحليل في السجل"); reload(); }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        toast.error(e instanceof Error ? e.message : "فشل التحليل");
      }
    }
    setLoading(false);
    abortRef.current = null;
  };

  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-accent" />
        <h3 className="text-xs font-bold text-foreground">تحليل الانحرافات بالذكاء الاصطناعي</h3>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="space-y-1">
          <Label className="text-[10px]">الصنف</Label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="h-9 w-full rounded-md border border-input bg-background px-2 text-xs"
          >
            <option value="">كل الأصناف</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <Label className="text-[10px]">من</Label>
          <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="h-9 text-xs" />
        </div>
        <div className="space-y-1">
          <Label className="text-[10px]">إلى</Label>
          <Input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="h-9 text-xs" />
        </div>
      </div>
      <p className="text-[11px] text-muted-foreground">
        عدد الانحرافات المختارة: <span className="font-bold text-destructive">{deviations.length}</span>
      </p>
      {loading ? (
        <Button variant="outline" className="w-full gap-2" onClick={() => abortRef.current?.abort()}>
          <Loader2 className="h-4 w-4 animate-spin" /> جاري التحليل... <Square className="h-3 w-3" /> إيقاف
        </Button>
      ) : (
        <Button className="w-full gap-2" onClick={analyze} disabled={deviations.length === 0}>
          <Sparkles className="h-4 w-4" /> حلّل واقترح الأسباب والخطوات
        </Button>
      )}
      {result && (
        <div className="rounded-md border border-border bg-background p-3 text-xs leading-relaxed">
          <ReactMarkdownLite text={result} />
        </div>
      )}
      <AIAnalysisHistory items={items} reload={reload} canDelete={isDeveloper} />
    </div>
  );
}
