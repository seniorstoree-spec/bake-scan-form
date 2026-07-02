import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList, LogIn, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useTeamMember } from "@/hooks/useTeamMember";
import { toast } from "sonner";

// Internal Supabase Auth account shared by all clients (transparent to users)
const SHARED_EMAIL = "Qc.Team@elabdfoods.com";
const SHARED_PASSWORD = "qc_4321";

async function ensureSupabaseSession() {
  const { data } = await supabase.auth.getSession();
  if (data.session) return;
  const { error } = await supabase.auth.signInWithPassword({
    email: SHARED_EMAIL,
    password: SHARED_PASSWORD,
  });
  if (error?.message?.includes("Invalid login")) {
    await supabase.auth.signUp({
      email: SHARED_EMAIL,
      password: SHARED_PASSWORD,
      options: { data: { full_name: "QC Team" } },
    });
    await supabase.auth.signInWithPassword({ email: SHARED_EMAIL, password: SHARED_PASSWORD });
  }
}

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { signInWithCredentials, member } = useTeamMember();
  const navigate = useNavigate();

  useEffect(() => {
    if (member) navigate("/", { replace: true });
  }, [member, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error("أدخل البريد الإلكتروني وكلمة المرور");
      return;
    }
    setLoading(true);
    try {
      await ensureSupabaseSession();
      const m = await signInWithCredentials(email.trim(), password);
      toast.success(`مرحباً ${m.name}`);
      navigate("/", { replace: true });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "فشل تسجيل الدخول";
      toast.error(msg);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4" dir="rtl">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg">
            <ClipboardList className="h-5 w-5 text-accent" />
            <span className="text-base font-bold">نظام مراقبة الجودة</span>
          </div>
          <p className="text-sm text-muted-foreground">تسجيل الدخول</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-border bg-card p-5">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">البريد الإلكتروني</Label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@elabdfoods.com"
              required
              className="text-sm"
              dir="ltr"
              autoFocus
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">كلمة المرور</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              className="text-sm"
              dir="ltr"
            />
          </div>

          <Button type="submit" className="w-full gap-2" disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogIn className="h-4 w-4" />}
            دخول
          </Button>
        </form>
      </div>
    </div>
  );
}
