import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";

export type AppRole = "admin" | "engineer" | "viewer" | "supervisor";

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
  const [authReady, setAuthReady] = useState(false);
  const authReadyRef = useRef(false);
  const requestIdRef = useRef(0);

  const fetchRoleAndProfile = useCallback(async (userId: string) => {
    const [roleRes, profileRes] = await Promise.all([
      supabase.from("user_roles").select("role").eq("user_id", userId).limit(1).maybeSingle(),
      supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    ]);

    if (roleRes.error) throw roleRes.error;
    if (profileRes.error) throw profileRes.error;

    const role = (roleRes.data?.role as AppRole) || null;
    const profile = profileRes.data ? { full_name: profileRes.data.full_name || "" } : null;
    return { role, profile };
  }, []);

  useEffect(() => {
    let isMounted = true;

    const syncSession = (session: Session | null) => {
      if (!isMounted) return;

      requestIdRef.current += 1;
      setState((prev) => ({
        user: session?.user ?? null,
        session,
        role: session?.user ? prev.role : null,
        profile: session?.user ? prev.profile : null,
        loading: !authReadyRef.current || !!session?.user,
      }));
    };

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      syncSession(session);
    });

    void supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (!isMounted) return;
        authReadyRef.current = true;
        setAuthReady(true);
        syncSession(session);
      })
      .catch((error) => {
        console.error("Failed to restore session:", error);
        if (!isMounted) return;
        authReadyRef.current = true;
        setAuthReady(true);
        requestIdRef.current += 1;
        setState({ user: null, session: null, role: null, profile: null, loading: false });
      });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!authReady) return;

    const currentRequestId = ++requestIdRef.current;
    const currentUser = state.user;
    const currentSession = state.session;

    if (!currentUser || !currentSession) {
      setState({ user: null, session: null, role: null, profile: null, loading: false });
      return;
    }

    setState((prev) => ({ ...prev, loading: true }));

    void fetchRoleAndProfile(currentUser.id)
      .then(({ role, profile }) => {
        if (requestIdRef.current !== currentRequestId) return;
        setState({
          user: currentUser,
          session: currentSession,
          role,
          profile,
          loading: false,
        });
      })
      .catch((error) => {
        if (requestIdRef.current !== currentRequestId) return;
        console.error("Failed to fetch role/profile:", error);
        setState({
          user: currentUser,
          session: currentSession,
          role: null,
          profile: null,
          loading: false,
        });
      });
  }, [authReady, fetchRoleAndProfile, state.session?.access_token, state.user?.id]);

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
  const isSupervisor = state.role === "supervisor";

  const DEVELOPER_USER_ID = "c4d29e69-8db0-4ad3-bd11-dd19a154859d";
  const isDeveloper = state.user?.id === DEVELOPER_USER_ID;

  return { ...state, signIn, signUp, signOut, isAdmin, isEngineer, isViewer, isSupervisor, isDeveloper };
}
