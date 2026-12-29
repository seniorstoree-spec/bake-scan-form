import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface ArchiveReading {
  value: number;
  timestamp: string;
}

export interface ArchiveEntry {
  id: string;
  production_date: string;
  shift: string;
  product_name: string;
  notes: string | null;
  engineer: string | null;
  stage: string | null;
  readings: ArchiveReading[] | null;
  average: number | null;
  min_value: number | null;
  max_value: number | null;
  out_of_range: number | null;
  created_at: string;
}

// PostgREST caps a response at 1000 rows unless a range is requested.
const ARCHIVE_LIMIT = 2000;
const REFETCH_DEBOUNCE_MS = 1500;

export function useProductionArchive() {
  const [entries, setEntries] = useState<ArchiveEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("production_archive")
      .select("*")
      .order("production_date", { ascending: false })
      .order("shift", { ascending: true })
      .limit(ARCHIVE_LIMIT);

    if (!error && data) {
      setEntries(data.map((d: any) => ({
        ...d,
        readings: Array.isArray(d.readings) ? d.readings : null,
      })));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchEntries();

    let refetchTimer: ReturnType<typeof setTimeout> | undefined;
    const channel = supabase
      .channel("production_archive_changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "production_archive" }, () => {
        if (refetchTimer) clearTimeout(refetchTimer);
        refetchTimer = setTimeout(() => void fetchEntries(), REFETCH_DEBOUNCE_MS);
      })
      .subscribe();

    return () => {
      if (refetchTimer) clearTimeout(refetchTimer);
      supabase.removeChannel(channel);
    };
  }, [fetchEntries]);

  return { entries, loading };
}
