import { useState, useCallback, useEffect } from "react";
import { Draft, StageName, ShiftType, DraftStats, Product, ReadingEntry } from "@/types";

const STORAGE_KEY = "qc_drafts";

function loadDrafts(): Draft[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveDrafts(drafts: Draft[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(drafts));
}

export function useDrafts() {
  const [drafts, setDrafts] = useState<Draft[]>(loadDrafts);

  useEffect(() => {
    saveDrafts(drafts);
  }, [drafts]);

  const createDraft = useCallback(
    (productId: string, stage: StageName, date: string, shift: ShiftType, engineer: string): Draft => {
      const draft: Draft = {
        id: crypto.randomUUID(),
        productId,
        stage,
        date,
        shift,
        engineer,
        readings: Array.from({ length: 12 }, () => ({ value: null, timestamp: null })),
        status: "in_progress",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setDrafts((prev) => [draft, ...prev]);
      return draft;
    },
    []
  );

  const updateReading = useCallback((draftId: string, index: number, value: number | null) => {
    setDrafts((prev) =>
      prev.map((d) => {
        if (d.id !== draftId) return d;
        const readings = [...d.readings];
        readings[index] = {
          value,
          timestamp: value !== null ? new Date().toISOString() : null,
        };
        const filledCount = readings.filter((r) => r.value !== null).length;
        return {
          ...d,
          readings,
          status: filledCount === 12 ? "completed" : "in_progress",
          updatedAt: new Date().toISOString(),
        };
      })
    );
  }, []);

  const updateDraftMeta = useCallback(
    (draftId: string, updates: Partial<Pick<Draft, "date" | "shift" | "engineer">>) => {
      setDrafts((prev) =>
        prev.map((d) =>
          d.id === draftId ? { ...d, ...updates, updatedAt: new Date().toISOString() } : d
        )
      );
    },
    []
  );

  const deleteDraft = useCallback((draftId: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== draftId));
  }, []);

  return { drafts, createDraft, updateReading, updateDraftMeta, deleteDraft, setDrafts };
}

export function getDraftStats(draft: Draft, products?: Product[]): DraftStats {
  const filled = draft.readings
    .map((r) => r.value)
    .filter((v): v is number => v !== null);
  if (filled.length === 0) {
    return { average: null, min: null, max: null, outOfRange: 0, filledCount: 0 };
  }

  const product = products?.find((p) => p.id === draft.productId);
  const range = product?.stages[draft.stage];
  const outOfRange = range
    ? filled.filter((v) => v < range.min || v > range.max).length
    : 0;

  return {
    average: Math.round((filled.reduce((a, b) => a + b, 0) / filled.length) * 100) / 100,
    min: Math.min(...filled),
    max: Math.max(...filled),
    outOfRange,
    filledCount: filled.length,
  };
}
