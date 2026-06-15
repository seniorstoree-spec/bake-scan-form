import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Trash2, UserPlus, Shield, Loader2, UserX, Clock, Eye, EyeOff, KeyRound, MailWarning, Crown,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useTeamMember, isDeveloperName } from "@/hooks/useTeamMember";
import { format } from "date-fns";

interface TeamMemberRow {
  id: string;
  name: string;
  role: string;
  is_active: boolean;
  created_at: string;
  password: string;
  must_change_password: boolean;
}

interface SessionRow {
  id: string;
  member_id: string;
  login_at: string;
  logout_at: string | null;
}

interface ResetRow {
  id: string;
  member_name: string;
  status: string;
  notes: string | null;
  created_at: string;
  resolved_at: string | null;
}

const roleLabelMap: Record<string, string> = {
  admin: "مدير",
  supervisor: "مشرف",
  engineer: "مهندس",
};

const roleColorMap: Record<string, string> = {
  admin: "bg-destructive text-destructive-foreground",
  supervisor: "bg-accent text-accent-foreground",
  engineer: "bg-primary text-primary-foreground",
};

export default function UserManagement() {
  const { isDeveloper } = useTeamMember();
  const [members, setMembers] = useState<TeamMemberRow[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [resets, setResets] = useState<ResetRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPassword, setNewPassword] = useState("qc_4321");
  const [newRole, setNewRole] = useState("engineer");
  const [creating, setCreating] = useState(false);
  const [showSessions, setShowSessions] = useState(false);
  const [visiblePw, setVisiblePw] = useState<Set<string>>(new Set());
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetNewPw, setResetNewPw] = useState("");

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [m, s, r] = await Promise.all([
        supabase.from("team_members").select("*").order("created_at", { ascending: true }),
        supabase.from("member_sessions").select("*").order("login_at", { ascending: false }).limit(100),
        supabase.from("password_reset_requests").select("*").order("created_at", { ascending: false }).limit(50),
      ]);
      setMembers((m.data || []) as unknown as TeamMemberRow[]);
      setSessions((s.data || []) as unknown as SessionRow[]);
      setResets((r.data || []) as unknown as ResetRow[]);
    } catch (e) {
      console.error(e);
      toast.error("خطأ في تحميل البيانات");
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleRoleChange = async (memberId: string, newRoleValue: string, name: string) => {
    if (isDeveloperName(name)) {
      toast.error("لا يمكن تغيير دور المطور");
      return;
    }
    try {
      const { error } = await supabase
        .from("team_members")
        .update({ role: newRoleValue as any })
        .eq("id", memberId);
      if (error) throw error;
      toast.success(`تم تغيير الدور إلى ${roleLabelMap[newRoleValue] || newRoleValue}`);
      fetchData();
    } catch (e: any) {
      toast.error("فشل في تغيير الدور: " + (e.message || ""));
    }
  };

  const handleAddMember = async () => {
    if (!newName.trim() || !newPassword) { toast.error("أدخل الاسم وكلمة المرور"); return; }
    setCreating(true);
    try {
      const { error } = await supabase
        .from("team_members")
        .insert({ name: newName.trim(), role: newRole as any, password: newPassword, must_change_password: false });
      if (error) throw error;
      toast.success("تمت إضافة العضو");
      setNewName(""); setNewPassword("qc_4321"); setNewRole("engineer");
      setShowAddForm(false);
      fetchData();
    } catch (e: any) {
      toast.error(e.message || "فشل في الإضافة");
    }
    setCreating(false);
  };

  const handleDeleteMember = async (id: string, name: string) => {
    if (isDeveloperName(name)) { toast.error("لا يمكن حذف المطور"); return; }
    if (!window.confirm(`حذف "${name}" نهائياً؟`)) return;
    try {
      const { error } = await supabase.from("team_members").delete().eq("id", id);
      if (error) throw error;
      toast.success("تم حذف العضو");
      fetchData();
    } catch (e: any) {
      toast.error(e.message || "فشل في الحذف");
    }
  };

  const handleResetPassword = async (id: string) => {
    if (!resetNewPw || resetNewPw.length < 4) { toast.error("كلمة المرور قصيرة"); return; }
    try {
      const { error } = await supabase
        .from("team_members")
        .update({ password: resetNewPw, must_change_password: true })
        .eq("id", id);
      if (error) throw error;
      toast.success("تم إعادة تعيين كلمة المرور");
      setResetTargetId(null); setResetNewPw("");
      fetchData();
    } catch (e: any) {
      toast.error(e.message || "فشل");
    }
  };

  const handleResolveRequest = async (id: string) => {
    try {
      const { error } = await supabase
        .from("password_reset_requests")
        .update({ status: "resolved", resolved_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
      toast.success("تم تعليم الطلب كمحلول");
      fetchData();
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const togglePw = (id: string) => {
    setVisiblePw((prev) => {
      const n = new Set(prev);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const pendingResets = resets.filter((r) => r.status === "pending");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-sm font-bold text-muted-foreground flex items-center gap-1.5">
          <Shield className="h-4 w-4" />
          إدارة المستخدمين
        </h2>
        <div className="flex gap-2">
          {isDeveloper && (
            <Button
              size="sm"
              variant={showSessions ? "default" : "outline"}
              onClick={() => setShowSessions(!showSessions)}
              className="h-8 text-xs"
            >
              <Clock className="h-3.5 w-3.5 ml-1" />
              الجلسات
            </Button>
          )}
          <Button
            size="sm"
            variant={showAddForm ? "outline" : "default"}
            onClick={() => setShowAddForm(!showAddForm)}
            className="h-8 text-xs"
          >
            <UserPlus className="h-3.5 w-3.5 ml-1" />
            {showAddForm ? "إلغاء" : "إضافة عضو"}
          </Button>
        </div>
      </div>

      {/* Pending reset requests - developer only */}
      {isDeveloper && pendingResets.length > 0 && (
        <Card className="p-3 border-destructive/50 bg-destructive/5">
          <h3 className="text-xs font-bold text-destructive flex items-center gap-1.5 mb-2">
            <MailWarning className="h-3.5 w-3.5" />
            طلبات استعادة كلمة المرور ({pendingResets.length})
          </h3>
          <div className="space-y-1.5">
            {pendingResets.map((r) => (
              <div key={r.id} className="flex items-center justify-between text-[11px] bg-card rounded p-2">
                <div>
                  <span className="font-semibold">{r.member_name}</span>
                  <span className="text-muted-foreground mr-2">
                    {format(new Date(r.created_at), "MM/dd HH:mm")}
                  </span>
                </div>
                <Button size="sm" variant="ghost" className="h-6 text-[10px]" onClick={() => handleResolveRequest(r.id)}>
                  تم الحل
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {showAddForm && (
        <Card className="p-4 space-y-3 border-accent/50">
          <h3 className="text-xs font-bold text-foreground">إضافة عضو جديد</h3>
          <div className="space-y-2">
            <div>
              <Label className="text-[11px]">الاسم</Label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="أدخل اسم العضو" className="h-9 text-sm" />
            </div>
            <div>
              <Label className="text-[11px]">كلمة المرور</Label>
              <Input value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="h-9 text-sm" dir="ltr" />
            </div>
            <div>
              <Label className="text-[11px]">الدور</Label>
              <Select value={newRole} onValueChange={setNewRole}>
                <SelectTrigger className="h-9 text-sm"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">مدير</SelectItem>
                  <SelectItem value="supervisor">مشرف</SelectItem>
                  <SelectItem value="engineer">مهندس</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={handleAddMember} disabled={creating} className="w-full h-9 text-sm">
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : "إضافة"}
          </Button>
        </Card>
      )}

      {/* Sessions View - Developer Only */}
      {showSessions && isDeveloper && (
        <Card className="p-4 space-y-3">
          <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
            <Clock className="h-3.5 w-3.5" />
            سجل الجلسات
          </h3>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {sessions.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-4">لا توجد جلسات</p>
            ) : (
              sessions.slice(0, 50).map((s) => {
                const memberName = members.find((mm) => mm.id === s.member_id)?.name || "غير معروف";
                return (
                  <div key={s.id} className="flex items-center justify-between text-[11px] border-b border-border pb-1.5">
                    <span className="font-semibold text-foreground">{memberName}</span>
                    <div className="flex gap-3 text-muted-foreground">
                      <span>دخول: {format(new Date(s.login_at), "MM/dd HH:mm")}</span>
                      <span>
                        خروج: {s.logout_at ? format(new Date(s.logout_at), "MM/dd HH:mm") : <Badge variant="outline" className="text-[9px] py-0">متصل</Badge>}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      )}

      {/* Members List */}
      <div className="space-y-2">
        <p className="text-[11px] text-muted-foreground font-semibold">
          الأعضاء ({members.length})
        </p>
        {members.map((m) => {
          const isDev = isDeveloperName(m.name);
          return (
            <Card key={m.id} className="p-3 space-y-2">
              <div className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate flex items-center gap-1">
                    {m.name}
                    {isDev && <Crown className="h-3 w-3 text-accent" />}
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    انضم: {format(new Date(m.created_at), "yyyy/MM/dd")}
                  </p>
                </div>

                <Badge className={`text-[10px] ${roleColorMap[m.role] || "bg-muted text-muted-foreground"}`}>
                  {roleLabelMap[m.role] || m.role}
                </Badge>

                {!isDev && (
                  <Select value={m.role} onValueChange={(v) => handleRoleChange(m.id, v, m.name)}>
                    <SelectTrigger className="h-7 w-20 text-[10px]"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">مدير</SelectItem>
                      <SelectItem value="supervisor">مشرف</SelectItem>
                      <SelectItem value="engineer">مهندس</SelectItem>
                    </SelectContent>
                  </Select>
                )}

                {!isDev && (
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => handleDeleteMember(m.id, m.name)}>
                    <UserX className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>

              {/* Password row - developer only */}
              {isDeveloper && (
                <div className="flex items-center gap-2 border-t border-border pt-2">
                  <KeyRound className="h-3 w-3 text-muted-foreground" />
                  <span className="text-[10px] text-muted-foreground">كلمة المرور:</span>
                  <code className="text-[11px] font-mono bg-muted px-2 py-0.5 rounded flex-1" dir="ltr">
                    {visiblePw.has(m.id) ? m.password : "••••••••"}
                  </code>
                  <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => togglePw(m.id)}>
                    {visiblePw.has(m.id) ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 text-[10px]"
                    onClick={() => { setResetTargetId(resetTargetId === m.id ? null : m.id); setResetNewPw(""); }}
                  >
                    تغيير
                  </Button>
                </div>
              )}

              {isDeveloper && resetTargetId === m.id && (
                <div className="flex gap-2 pt-1">
                  <Input
                    type="text"
                    value={resetNewPw}
                    onChange={(e) => setResetNewPw(e.target.value)}
                    placeholder="كلمة المرور الجديدة"
                    className="h-7 text-xs"
                    dir="ltr"
                    autoFocus
                  />
                  <Button size="sm" className="h-7 text-xs" onClick={() => handleResetPassword(m.id)}>
                    حفظ
                  </Button>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}
