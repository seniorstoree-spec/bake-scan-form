import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList, LogIn, Loader2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/hooks/useAuth";
import { useTeamMember } from "@/hooks/useTeamMember";
import { toast } from "sonner";

const SHARED_EMAIL = "Qc.Team@elabdfoods.com";
const SHARED_PASSWORD = "qc_4321";

export default function Login() {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [devMode, setDevMode] = useState(false);
  const [devEmail, setDevEmail] = useState("");
  const [devPassword, setDevPassword] = useState("");
  const { signIn, user } = useAuth();
  const { registerAndSelect } = useTeamMember();
  const navigate = useNavigate();

  if (user) {
    navigate("/", { replace: true });
    return null;
  }

  const handleTeamLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error("يرجى إدخال اسمك");
      return;
    }
    setLoading(true);
    try {
      const { error } = await signIn(SHARED_EMAIL, SHARED_PASSWORD);
      if (error) {
        // If account doesn't exist yet, create it
        if (error.message.includes("Invalid login")) {
          const { supabase } = await import("@/integrations/supabase/client");
          const { error: signUpError } = await supabase.auth.signUp({
            email: SHARED_EMAIL,
            password: SHARED_PASSWORD,
            options: { data: { full_name: "QC Team" } },
          });
          if (signUpError) throw signUpError;
          // Try login again
          const { error: retryError } = await signIn(SHARED_EMAIL, SHARED_PASSWORD);
          if (retryError) throw retryError;
        } else {
          throw error;
        }
      }
      await registerAndSelect(name.trim());
      toast.success(`مرحباً ${name.trim()}`);
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || "فشل تسجيل الدخول");
    }
    setLoading(false);
  };

  const handleDevLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await signIn(devEmail, devPassword);
    if (error) {
      toast.error("بيانات الدخول غير صحيحة");
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4" dir="rtl">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-lg">
            <ClipboardList className="h-5 w-5 text-accent" />
            <span className="text-base font-bold">نظام جودة الإنتاج</span>
          </div>
          <p className="text-sm text-muted-foreground">
            {devMode ? "تسجيل دخول المطور" : "تسجيل الدخول"}
          </p>
        </div>

        {!devMode ? (
          <form onSubmit={handleTeamLogin} className="space-y-4 rounded-lg border border-border bg-card p-5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">اسم المستخدم</Label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="أدخل اسمك الكامل"
                required
                className="text-sm"
                autoFocus
              />
            </div>

            <Button type="submit" className="w-full gap-2" disabled={loading}>
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogIn className="h-4 w-4" />
              )}
              دخول
            </Button>

            <div className="text-center">
              <button
                type="button"
                onClick={() => setDevMode(true)}
                className="text-[10px] text-muted-foreground/50 hover:text-muted-foreground"
              >
                <KeyRound className="h-3 w-3 inline ml-1" />
                دخول المطور
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleDevLogin} className="space-y-4 rounded-lg border border-border bg-card p-5">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">البريد الإلكتروني</Label>
              <Input
                type="email"
                value={devEmail}
                onChange={(e) => setDevEmail(e.target.value)}
                placeholder="developer@email.com"
                required
                className="text-sm"
                dir="ltr"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">كلمة المرور</Label>
              <Input
                type="password"
                value={devPassword}
                onChange={(e) => setDevPassword(e.target.value)}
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

            <div className="text-center">
              <button
                type="button"
                onClick={() => setDevMode(false)}
                className="text-xs text-accent hover:underline"
              >
                رجوع لتسجيل دخول الفريق
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
