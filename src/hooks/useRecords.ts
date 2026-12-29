import { useState, useCallback, useEffect } from "react";
import { QCRecord, QCReadingEntry, Draft, Product, ShiftType } from "@/types";
import { supabase } from "@/integrations/supabase/client";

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
        .order("created_at", { ascending: false });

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

    // Realtime subscription
    const channel = supabase
      .channel("records-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "production_archive" },
        () => {
          fetchRecords();
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      supabase.removeChannel(channel);
    };
  }, [enabled]);

  const submitDraft = useCallback((draft: Draft, products?: Product[]): QCRecord | null => {
    const filledEntries = draft.readings.filter(
      (r): r is { value: number; timestamp: string } => r.value !== null && r.timestamp !== null
    );
    if (filledEntries.length !== 12) return null;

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
    if (archiveProduct) {
      const archiveDate = new Date(draft.date).toISOString().split("T")[0];
      supabase.from("production_archive").insert({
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
      } as any).then(({ error }) => {
        if (error) console.error("Archive insert error:", error);
      });
    }

    return record;
  }, []);

  return { records, submitDraft, loading };
}
