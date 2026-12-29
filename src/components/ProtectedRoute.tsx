import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { ensureSupabaseSession } from "@/lib/sharedSession";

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
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-3">
          {failed ? (
            <>
              <p className="text-sm text-muted-foreground">تعذر الاتصال، تأكد من الإنترنت</p>
              <button onClick={() => void connect()} className="text-sm font-semibold text-accent">
                إعادة المحاولة
              </button>
            </>
          ) : (
            <>
              <div className="h-8 w-8 mx-auto border-2 border-accent border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-muted-foreground">جاري التحميل...</p>
            </>
          )}
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
