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

const AUTH_KEY = "qc_auth_v2";

// Fixed credentials — the only accepted login pairs
export const USER_EMAIL = "QC.Team@elabdfoods.com";
export const USER_PASSWORD = "QC@1234";
export const DEV_EMAIL = "eslam.kamel@elabdfoods.com";
export const DEV_PASSWORD = "Ee1986";

interface StoredAuth {
  email: string;
  isDeveloper: boolean;
  name: string;
}

const SHARED: StoredAuth = { email: USER_EMAIL, isDeveloper: false, name: "QC Team" };

function readStored(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    return raw ? (JSON.parse(raw) as StoredAuth) : null;
  } catch {
    return null;
  }
}

function buildMember(stored: StoredAuth): TeamMember {
  return {
    id: stored.isDeveloper ? "developer" : "shared-user",
    name: stored.name,
    role: stored.isDeveloper ? "admin" : "engineer",
    is_active: true,
    created_at: new Date().toISOString(),
    must_change_password: false,
  };
}

export function isDeveloperName(name?: string | null) {
  if (!name) return false;
  return name.trim().toLowerCase() === "eslam kamel";
}

export function useTeamMember() {
  const [member, setMember] = useState<TeamMember | null>(() => {
    const s = readStored();
    return buildMember(s ?? SHARED);
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const s = readStored();
    if (s) setMember(buildMember(s));
  }, []);

  /** Sign in with the fixed email + password pairs */
  const signInWithCredentials = useCallback(
    async (email: string, password: string): Promise<TeamMember> => {
      const e = email.trim();
      const isUser = e.toLowerCase() === USER_EMAIL.toLowerCase() && password === USER_PASSWORD;
      const isDev = e.toLowerCase() === DEV_EMAIL.toLowerCase() && password === DEV_PASSWORD;
      if (isUser) {
        const m = buildMember(SHARED);
        setMember(m);
        return m;
      }
      if (!isDev) {
        throw new Error("بيانات الدخول غير صحيحة");
      }
      const stored: StoredAuth = {
        email: e,
        isDeveloper: isDev,
        name: isDev ? "Eslam Kamel" : "QC Team",
      };
      localStorage.setItem(AUTH_KEY, JSON.stringify(stored));
      const m = buildMember(stored);
      setMember(m);
      return m;
    },
    []
  );

  const logout = useCallback(async () => {
    localStorage.removeItem(AUTH_KEY);
    setMember(buildMember(SHARED));
  }, []);

  const isDeveloper = !!member && member.id === "developer";

  return {
    member,
    memberLoading: loading,
    isDeveloper,
    signInWithCredentials,
    logout,
    // Stubs kept so existing callers compile (no-ops for the new fixed-credential flow)
    changeOwnPassword: async (_p: string) => {},
    requestPasswordReset: async (_n: string) => "",
    signInWithName: async (_n: string, _p: string) => {
      throw new Error("Use signInWithCredentials");
    },
    registerWithPassword: async (_n: string, _p: string) => {
      throw new Error("التسجيل غير متاح");
    },
    selectMember: async (_m: TeamMember) => {},
    registerAndSelect: async (_n: string) => {
      throw new Error("التسجيل غير متاح");
    },
  };
}
