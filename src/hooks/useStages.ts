import { useState, useCallback, useEffect } from "react";
import { Stage } from "@/types";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const CACHE_KEY = "qc_cache_stages";

// Last loaded list, shown immediately while fresh data is fetched
function readCache(): Stage[] {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
  } catch {
    return [];
  }
}

function writeCache(data: Stage[]) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    // storage full or blocked: caching is optional
  }
}

export function useStages() {
  const [stages, setStages] = useState<Stage[]>(readCache);
  const [loading, setLoading] = useState(true);

  const loadStages = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("stages")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      const list = (data || []).map((r: any) => ({
          id: r.id,
          name: r.name,
          label: r.label,
          sortOrder: r.sort_order,
        }));
      setStages(list);
      writeCache(list);
    } catch (err) {
      console.error("Failed to load stages:", err);
      toast.error("فشل تحميل المراحل");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStages();

    const channelName = `stages-realtime-${crypto.randomUUID()}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "stages" },
        () => loadStages()
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [loadStages]);

  const addStage = useCallback(async (name: string, label: string) => {
    const maxOrder = stages.length > 0 ? Math.max(...stages.map((s) => s.sortOrder)) : 0;
    const { error } = await supabase
      .from("stages")
      .insert({ name, label, sort_order: maxOrder + 1 });
    if (error) throw error;
  }, [stages]);

  const updateStage = useCallback(async (id: string, label: string) => {
    const { error } = await supabase
      .from("stages")
      .update({ label })
      .eq("id", id);
    if (error) throw error;
  }, []);

  const deleteStage = useCallback(async (id: string) => {
    const { error } = await supabase
      .from("stages")
      .delete()
      .eq("id", id);
    if (error) throw error;
  }, []);

  // Helper: get label by stage name
  const getStageLabel = useCallback(
    (name: string): string => {
      return stages.find((s) => s.name === name)?.label ?? name;
    },
    [stages]
  );

  return { stages, loading, addStage, updateStage, deleteStage, getStageLabel, refresh: loadStages };
}
