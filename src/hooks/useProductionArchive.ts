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

export function useProductionArchive() {
  const [entries, setEntries] = useState<ArchiveEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEntries = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("production_archive")
      .select("*")
      .order("production_date", { ascending: false })
      .order("shift", { ascending: true });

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

    const channel = supabase
      .channel("production_archive_changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "production_archive" }, () => {
        fetchEntries();
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [fetchEntries]);

  return { entries, loading };
}
