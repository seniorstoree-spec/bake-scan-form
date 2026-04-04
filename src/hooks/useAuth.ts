import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

export type AppRole = "admin" | "engineer" | "viewer";

interface AuthState {
  user: User | null;
  session: Session | null;
  role: AppRole | null;
  profile: { full_name: string } | null;
  loading: boolean;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    session: null,
    role: null,
    profile: null,
    loading: true,
  });

  const fetchRoleAndProfile = useCallback(async (userId: string) => {
    const [roleRes, profileRes] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId).limit(1).single(),
      supabase.from("profiles").select("full_name").eq("id", userId).single(),
    ]);

    const role = (roleRes.data?.role as AppRole) || null;
    const profile = profileRes.data ? { full_name: profileRes.data.full_name || "" } : null;
    return { role, profile };
  }, []);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (_event, session) => {
        if (session?.user) {
          setState((prev) => ({ ...prev, user: session.user, session, loading: true }));
          try {
            const { role, profile } = await fetchRoleAndProfile(session.user.id);
            setState({ user: session.user, session, role, profile, loading: false });
          } catch (e) {
            console.error("Failed to fetch role/profile:", e);
            setState({ user: session.user, session, role: null, profile: null, loading: false });
          }
        } else {
          setState({ user: null, session: null, role: null, profile: null, loading: false });
        }
      }
    );

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        try {
          const { role, profile } = await fetchRoleAndProfile(session.user.id);
          setState({ user: session.user, session, role, profile, loading: false });
        } catch (e) {
          console.error("Failed to fetch role/profile:", e);
          setState({ user: session.user, session, role: null, profile: null, loading: false });
        }
      } else {
        setState({ user: null, session: null, role: null, profile: null, loading: false });
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchRoleAndProfile]);

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error };
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: window.location.origin,
      },
    });
    return { error };
  };

  const signOut = async () => {
    await supabase.auth.signOut();
  };

  const isAdmin = state.role === "admin";
  const isEngineer = state.role === "engineer";
  const isViewer = state.role === "viewer";

  return { ...state, signIn, signUp, signOut, isAdmin, isEngineer, isViewer };
}
