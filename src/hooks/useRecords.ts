import { useState, useCallback, useEffect } from "react";
import { format } from "date-fns";
import { QCRecord, QCReadingEntry, Draft, Product, ShiftType } from "@/types";
import { supabase } from "@/integrations/supabase/client";

// PostgREST returns at most 1000 rows unless a range is asked for, and the whole
// table used to be fetched with no limit. Cap it explicitly and keep the newest.
const RECORDS_LIMIT = 2000;
// Realtime used to trigger a full table re-read on every single change.
const REFETCH_DEBOUNCE_MS = 1500;

/** A draft date is either yyyy-mm-dd (new drafts) or a full ISO instant (older drafts). */
export function productionDateOnly(value: string): string {
  if (!value) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = new Date(value);
  if (isNaN(d.getTime())) return value.slice(0, 10);
  // Older drafts stored local midnight converted to UTC; read it back in local
  // time so the day is the one the engineer picked.
  return format(d, "yyyy-MM-dd");
}

export function useRecords(enabled = true) {
  const [records, setRecords] = useState<QCRecord[]>([]);
  const [loading, setLoading] = useState(true);

  // Load records from production_archive
  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function fetchRecords() {
      const { data, error } = await supabase
        .from("production_archive")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(RECORDS_LIMIT);

      if (cancelled) return;

      if (error) {
        console.error("Error loading records:", error);
        setLoading(false);
        return;
      }

      // Fetch all products to map product_name → product id
      const { data: products } = await supabase.from("products").select("id, name");
      if (cancelled) return;

      const productMap = new Map<string, string>();
      products?.forEach((p) => productMap.set(p.name, p.id));

      const mapped: QCRecord[] = (data || []).map((row) => {
        const rawReadings = Array.isArray(row.readings) ? row.readings : [];
        const readings: QCReadingEntry[] = rawReadings.map((r: any) => ({
          value: Number(r.value),
          timestamp: String(r.timestamp),
        }));

        return {
          id: row.id,
          productId: productMap.get(row.product_name) || row.product_name,
          stage: row.stage || "",
          date: row.production_date,
          shift: (row.shift as ShiftType) || "صباحي",
          engineer: row.engineer || "",
          readings,
          average: row.average ?? 0,
          min: row.min_value ?? 0,
          max: row.max_value ?? 0,
          outOfRange: row.out_of_range ?? 0,
          submittedAt: row.created_at,
        };
      });

      setRecords(mapped);
      setLoading(false);
    }

    fetchRecords();

    // Realtime subscription, debounced so a burst of writes costs one re-read.
    let refetchTimer: ReturnType<typeof setTimeout> | undefined;
    const channel = supabase
      .channel("records-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "production_archive" },
        () => {
          if (refetchTimer) clearTimeout(refetchTimer);
          refetchTimer = setTimeout(() => void fetchRecords(), REFETCH_DEBOUNCE_MS);
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      if (refetchTimer) clearTimeout(refetchTimer);
      supabase.removeChannel(channel);
    };
  }, [enabled]);

  /**
   * Writes the record and resolves only once the database has accepted it.
   * Throws on any failure so the caller can keep the draft and tell the user.
   */
  const submitDraft = useCallback(async (draft: Draft, products?: Product[]): Promise<QCRecord> => {
    const filledEntries = draft.readings.filter(
      (r): r is { value: number; timestamp: string } => r.value !== null && r.timestamp !== null
    );
    if (filledEntries.length !== 12) {
      throw new Error("القراءات غير مكتملة — المطلوب 12 قراءة.");
    }

    const values = filledEntries.map((r) => r.value);
    const product = products?.find((p) => p.id === draft.productId);
    const range = product?.stages[draft.stage];
    const outOfRange = range
      ? values.filter((v) => v < range.min || v > range.max).length
      : 0;

    const readings: QCReadingEntry[] = filledEntries.map((r) => ({
      value: r.value,
      timestamp: r.timestamp,
    }));

    const record: QCRecord = {
      id: crypto.randomUUID(),
      productId: draft.productId,
      stage: draft.stage,
      date: draft.date,
      shift: draft.shift,
      engineer: draft.engineer,
      readings,
      average: Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100,
      min: Math.min(...values),
      max: Math.max(...values),
      outOfRange,
      submittedAt: new Date().toISOString(),
    };

    // Save to production_archive (realtime will update records list)
    const archiveProduct = products?.find((p) => p.id === draft.productId);
    if (!archiveProduct) {
      throw new Error("الصنف غير موجود — أعد اختيار الصنف ثم حاول مرة أخرى.");
    }

    const archiveDate = productionDateOnly(draft.date);
    if (!archiveDate) {
      throw new Error("تاريخ العملية غير صحيح — أعد اختيار التاريخ.");
    }

    const { error } = await supabase.from("production_archive").insert({
      production_date: archiveDate,
      shift: draft.shift as string,
      product_name: archiveProduct.name,
      engineer: draft.engineer,
      stage: draft.stage,
      readings: JSON.parse(JSON.stringify(readings)),
      average: record.average,
      min_value: record.min,
      max_value: record.max,
      out_of_range: record.outOfRange,
    } as any);

    if (error) {
      throw new Error(`تعذر حفظ البيانات — ${error.message}. لم يتم الحفظ، حاول مرة أخرى.`);
    }

    return record;
  }, []);

  return { records, submitDraft, loading };
}
