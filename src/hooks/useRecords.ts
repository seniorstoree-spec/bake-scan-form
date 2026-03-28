import { useState, useCallback, useEffect } from "react";
import { QCRecord, Draft, Product } from "@/types";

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
    const filled = draft.readings.filter((r): r is number => r !== null);
    if (filled.length !== 12) return null;

    const product = products?.find((p) => p.id === draft.productId);
    const range = product?.stages[draft.stage];
    const outOfRange = range
      ? filled.filter((v) => v < range.min || v > range.max).length
      : 0;

    const record: QCRecord = {
      id: crypto.randomUUID(),
      productId: draft.productId,
      stage: draft.stage,
      date: draft.date,
      shift: draft.shift,
      engineer: draft.engineer,
      readings: filled,
      average: Math.round((filled.reduce((a, b) => a + b, 0) / filled.length) * 100) / 100,
      min: Math.min(...filled),
      max: Math.max(...filled),
      outOfRange,
      submittedAt: new Date().toISOString(),
    };

    setRecords((prev) => [record, ...prev]);
    return record;
  }, []);

  return { records, submitDraft };
}
