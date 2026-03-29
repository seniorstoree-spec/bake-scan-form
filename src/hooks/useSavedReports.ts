import { useState, useCallback, useEffect } from "react";
import { SavedReport, ReportFilters } from "@/types";

const STORAGE_KEY = "qc_saved_reports";

export function useSavedReports() {
  const [savedReports, setSavedReports] = useState<SavedReport[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(savedReports));
  }, [savedReports]);

  const saveReport = useCallback((name: string, filters: ReportFilters) => {
    const report: SavedReport = {
      id: crypto.randomUUID(),
      name,
      filters,
      createdAt: new Date().toISOString(),
    };
    setSavedReports((prev) => [report, ...prev]);
    return report;
  }, []);

  const deleteReport = useCallback((id: string) => {
    setSavedReports((prev) => prev.filter((r) => r.id !== id));
  }, []);

  return { savedReports, saveReport, deleteReport };
}
