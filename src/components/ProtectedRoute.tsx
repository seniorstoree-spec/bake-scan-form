import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ensureSupabaseSession } from "@/lib/sharedSession";
import StartupShell from "@/components/StartupShell";

// Only waits for a session (required by RLS). Role/profile are not needed for the first screen.
export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  const connect = useCallback(async () => {
    setFailed(false);
    try {
      await ensureSupabaseSession();
      const { data } = await supabase.auth.getSession();
      if (data.session) setReady(true);
      else setFailed(true);
    } catch (error) {
      console.error("Failed to start session:", error);
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void connect();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") {
        setReady(false);
        // Deferred: calling Supabase auth inside this callback can deadlock
        setTimeout(() => void connect(), 0);
      }
    });
    return () => subscription.unsubscribe();
  }, [connect]);

  if (!ready) {
    // The header and tabs are on screen while the session is being restored, so the
    // phone is never blank while Supabase answers.
    return <StartupShell failed={failed} onRetry={() => void connect()} />;
  }

  return <>{children}</>;
}
