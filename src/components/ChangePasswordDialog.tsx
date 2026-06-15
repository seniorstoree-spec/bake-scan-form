import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Loader2, KeyRound } from "lucide-react";
import { toast } from "sonner";

interface Props {
  open: boolean;
  onSubmit: (newPassword: string) => Promise<void>;
}

export default function ChangePasswordDialog({ open, onSubmit }: Props) {
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.length < 4) return toast.error("كلمة المرور قصيرة جداً");
    if (pw !== confirm) return toast.error("كلمتا المرور غير متطابقتين");
    setLoading(true);
    try {
      await onSubmit(pw);
      toast.success("تم تعيين كلمة المرور");
    } catch (e: any) {
      toast.error(e.message || "فشل التحديث");
    }
    setLoading(false);
  };

  return (
    <Dialog open={open}>
      <DialogContent dir="rtl" className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4" />
            تعيين كلمة مرور جديدة
          </DialogTitle>
          <DialogDescription className="text-xs">
            يجب تعيين كلمة مرور خاصة بك قبل المتابعة
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">كلمة المرور الجديدة</Label>
            <Input type="password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus required />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">تأكيد كلمة المرور</Label>
            <Input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} required />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "حفظ"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
