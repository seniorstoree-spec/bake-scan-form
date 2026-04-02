import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface ArchiveEntry {
  id: string;
  production_date: string;
  shift: string;
  product_name: string;
  notes: string | null;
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
      setEntries(data);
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
