import { useState, useCallback, useEffect } from "react";
import { QCRecord, QCReadingEntry, Draft, Product } from "@/types";
import { supabase } from "@/integrations/supabase/client";

const STORAGE_KEY = "qc_records";

function loadRecords(): QCRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveRecords(records: QCRecord[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

export function useRecords() {
  const [records, setRecords] = useState<QCRecord[]>(loadRecords);

  useEffect(() => {
    saveRecords(records);
  }, [records]);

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

    setRecords((prev) => [record, ...prev]);

    // Auto-archive: save product to production_archive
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

  return { records, submitDraft };
}
