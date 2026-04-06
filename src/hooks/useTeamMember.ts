import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

const MEMBER_KEY = "qc_team_member_id";
const SESSION_KEY = "qc_session_id";

export function useTeamMember() {
  const [member, setMember] = useState<TeamMember | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const memberId = localStorage.getItem(MEMBER_KEY);
    if (memberId) {
      supabase
        .from("team_members")
        .select("*")
        .eq("id", memberId)
        .maybeSingle()
        .then(({ data }) => {
          if (data) setMember(data as unknown as TeamMember);
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const selectMember = useCallback(async (m: TeamMember) => {
    setMember(m);
    localStorage.setItem(MEMBER_KEY, m.id);
    const { data: session } = await supabase
      .from("member_sessions")
      .insert({ member_id: m.id })
      .select("id")
      .single();
    if (session) localStorage.setItem(SESSION_KEY, session.id);
  }, []);

  const registerAndSelect = useCallback(
    async (name: string): Promise<TeamMember> => {
      const trimmed = name.trim();
      const { data: existing } = await supabase
        .from("team_members")
        .select("*")
        .eq("name", trimmed)
        .maybeSingle();

      if (existing) {
        const tm = existing as unknown as TeamMember;
        await selectMember(tm);
        return tm;
      }

      const { data: created, error } = await supabase
        .from("team_members")
        .insert({ name: trimmed })
        .select("*")
        .single();
      if (error) throw error;

      const tm = created as unknown as TeamMember;
      await selectMember(tm);
      return tm;
    },
    [selectMember]
  );

  const logout = useCallback(async () => {
    const sessionId = localStorage.getItem(SESSION_KEY);
    if (sessionId) {
      await supabase
        .from("member_sessions")
        .update({ logout_at: new Date().toISOString() })
        .eq("id", sessionId);
    }
    localStorage.removeItem(MEMBER_KEY);
    localStorage.removeItem(SESSION_KEY);
    setMember(null);
  }, []);

  return { member, memberLoading: loading, selectMember, registerAndSelect, logout };
}
