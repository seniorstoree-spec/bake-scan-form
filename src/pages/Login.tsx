import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList, LogIn, Loader2, KeyRound, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useTeamMember } from "@/hooks/useTeamMember";
import { toast } from "sonner";

// Hidden shared Supabase Auth account (transparent to users)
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
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"login" | "register">("login");
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotName, setForgotName] = useState("");
  const [forgotLoading, setForgotLoading] = useState(false);
  const { signInWithName, registerWithPassword, requestPasswordReset, member } = useTeamMember();
  const navigate = useNavigate();

  useEffect(() => {
    if (member) navigate("/", { replace: true });
  }, [member, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !password) {
      toast.error("أدخل الاسم وكلمة المرور");
      return;
    }
    setLoading(true);
    try {
      await ensureSupabaseSession();
      const m =
        mode === "login"
          ? await signInWithName(name.trim(), password)
          : await registerWithPassword(name.trim(), password);
      toast.success(`مرحباً ${m.name}`);
      navigate("/", { replace: true });
    } catch (err: any) {
      toast.error(err.message || "فشل تسجيل الدخول");
    }
    setLoading(false);
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotName.trim()) return toast.error("أدخل اسمك");
    setForgotLoading(true);
    try {
      await ensureSupabaseSession();
      await requestPasswordReset(forgotName.trim());
      toast.success("تم إرسال طلبك للمطور، سيتم التواصل معك قريباً");
      setForgotOpen(false);
      setForgotName("");
    } catch (e: any) {
      toast.error(e.message || "فشل إرسال الطلب");
    }
    setForgotLoading(false);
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
            {mode === "login" ? "تسجيل الدخول" : "إنشاء حساب جديد"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 rounded-lg border border-border bg-card p-5">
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
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : mode === "login" ? (
              <LogIn className="h-4 w-4" />
            ) : (
              <UserPlus className="h-4 w-4" />
            )}
            {mode === "login" ? "دخول" : "إنشاء حساب"}
          </Button>

          <div className="flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={() => setMode(mode === "login" ? "register" : "login")}
              className="text-accent hover:underline"
            >
              {mode === "login" ? "إنشاء حساب جديد" : "لدي حساب بالفعل"}
            </button>
            {mode === "login" && (
              <button
                type="button"
                onClick={() => setForgotOpen(true)}
                className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1"
              >
                <KeyRound className="h-3 w-3" />
                نسيت كلمة المرور؟
              </button>
            )}
          </div>
        </form>
      </div>

      <Dialog open={forgotOpen} onOpenChange={setForgotOpen}>
        <DialogContent dir="rtl" className="max-w-sm">
          <DialogHeader>
            <DialogTitle>استعادة كلمة المرور</DialogTitle>
            <DialogDescription className="text-xs">
              سيتم إرسال طلبك إلى المطور لإعادة تعيين كلمة المرور
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleForgot} className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs">اسم المستخدم</Label>
              <Input
                value={forgotName}
                onChange={(e) => setForgotName(e.target.value)}
                placeholder="أدخل اسمك"
                required
                autoFocus
              />
            </div>
            <Button type="submit" disabled={forgotLoading} className="w-full">
              {forgotLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "إرسال الطلب"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
