import { supabase } from "@/integrations/supabase/client";

// Internal backend account shared by all clients (transparent to users)
const SHARED_EMAIL = "Qc.Team@elabdfoods.com";
const SHARED_PASSWORD = "qc_4321";

let pending: Promise<void> | null = null;

export function ensureSupabaseSession(): Promise<void> {
  if (pending) return pending;
  pending = (async () => {
    const { data } = await supabase.auth.getSession();
    if (data.session) return;
    await supabase.auth.signInWithPassword({ email: SHARED_EMAIL, password: SHARED_PASSWORD });
  })().finally(() => {
    pending = null;
  });
  return pending;
}
