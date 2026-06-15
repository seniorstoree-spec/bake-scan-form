import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  password?: string;
  must_change_password?: boolean;
}

const MEMBER_KEY = "qc_team_member_id";
const SESSION_KEY = "qc_session_id";

const DEVELOPER_NAMES = ["اسلام محمد", "إسلام محمد", "Eslam Mohamed", "Islam Mohamed"];

export function isDeveloperName(name?: string | null) {
  if (!name) return false;
  return DEVELOPER_NAMES.includes(name.trim());
}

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

  const _startSession = useCallback(async (m: TeamMember) => {
    setMember(m);
    localStorage.setItem(MEMBER_KEY, m.id);
    const { data: session } = await supabase
      .from("member_sessions")
      .insert({ member_id: m.id })
      .select("id")
      .single();
    if (session) localStorage.setItem(SESSION_KEY, session.id);
  }, []);

  /** Sign in by name + password (verifies against team_members table) */
  const signInWithName = useCallback(
    async (name: string, password: string): Promise<TeamMember> => {
      const trimmed = name.trim();
      const { data, error } = await supabase
        .from("team_members")
        .select("*")
        .eq("name", trimmed)
        .maybeSingle();
      if (error) throw error;
      if (!data) throw new Error("اسم المستخدم غير موجود");
      const m = data as unknown as TeamMember;
      if (m.password !== password) throw new Error("كلمة المرور غير صحيحة");
      await _startSession(m);
      return m;
    },
    [_startSession]
  );

  /** Register a new member with name + password (auto sign in) */
  const registerWithPassword = useCallback(
    async (name: string, password: string): Promise<TeamMember> => {
      const trimmed = name.trim();
      const { data: existing } = await supabase
        .from("team_members")
        .select("*")
        .eq("name", trimmed)
        .maybeSingle();
      if (existing) throw new Error("هذا الاسم موجود مسبقاً");
      const { data: created, error } = await supabase
        .from("team_members")
        .insert({ name: trimmed, password, must_change_password: false })
        .select("*")
        .single();
      if (error) throw error;
      const m = created as unknown as TeamMember;
      await _startSession(m);
      return m;
    },
    [_startSession]
  );

  /** Update current member's password */
  const changeOwnPassword = useCallback(
    async (newPassword: string) => {
      if (!member) throw new Error("لا يوجد مستخدم");
      const { error } = await supabase
        .from("team_members")
        .update({ password: newPassword, must_change_password: false })
        .eq("id", member.id);
      if (error) throw error;
      setMember({ ...member, password: newPassword, must_change_password: false });
    },
    [member]
  );

  /** Request a password reset (notify developer) */
  const requestPasswordReset = useCallback(async (name: string) => {
    const trimmed = name.trim();
    const { data, error } = await supabase
      .from("password_reset_requests")
      .insert({ member_name: trimmed })
      .select("id")
      .single();
    if (error) throw error;
    // Fire-and-forget edge function for email notification
    supabase.functions
      .invoke("notify-password-reset", {
        body: { memberName: trimmed, requestId: data.id },
      })
      .catch((e) => console.warn("Email notify failed:", e));
    return data.id;
  }, []);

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

  const isDeveloper = isDeveloperName(member?.name);

  return {
    member,
    memberLoading: loading,
    isDeveloper,
    signInWithName,
    registerWithPassword,
    changeOwnPassword,
    requestPasswordReset,
    logout,
    // Legacy aliases kept for any existing callers
    selectMember: _startSession,
    registerAndSelect: async (name: string) => registerWithPassword(name, "qc_4321"),
  };
}
