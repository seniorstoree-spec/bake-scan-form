import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2, UserPlus, Shield, Loader2, Crown, UserX, Clock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useAuth } from "@/hooks/useAuth";
import { format } from "date-fns";

interface TeamMemberRow {
  id: string;
  name: string;
  role: string;
  is_active: boolean;
  created_at: string;
}

interface SessionRow {
  id: string;
  member_id: string;
  login_at: string;
  logout_at: string | null;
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
  const { isDeveloper } = useAuth();
  const [members, setMembers] = useState<TeamMemberRow[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newRole, setNewRole] = useState("engineer");
  const [creating, setCreating] = useState(false);
  const [showSessions, setShowSessions] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [membersRes, sessionsRes] = await Promise.all([
        supabase.from("team_members").select("*").order("created_at", { ascending: true }),
        supabase.from("member_sessions").select("*").order("login_at", { ascending: false }).limit(100),
      ]);
      setMembers((membersRes.data || []) as unknown as TeamMemberRow[]);
      setSessions((sessionsRes.data || []) as unknown as SessionRow[]);
    } catch (e) {
      console.error(e);
      toast.error("خطأ في تحميل البيانات");
    }
    setLoading(false);
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleRoleChange = async (memberId: string, newRoleValue: string) => {
    try {
      const { error } = await supabase
        .from("team_members")
        .update({ role: newRoleValue as any })
        .eq("id", memberId);
      if (error) throw error;
      toast.success(`تم تغيير الدور إلى ${roleLabelMap[newRole] || newRole}`);
      fetchData();
    } catch (e: any) {
      toast.error("فشل في تغيير الدور: " + (e.message || ""));
    }
  };

  const handleAddMember = async () => {
    if (!newName.trim()) { toast.error("أدخل الاسم"); return; }
    setCreating(true);
    try {
      const { error } = await supabase
        .from("team_members")
        .insert({ name: newName.trim(), role: newRole as any });
      if (error) throw error;
      toast.success("تمت إضافة العضو");
      setNewName("");
      setNewRole("engineer");
      setShowAddForm(false);
      fetchData();
    } catch (e: any) {
      toast.error(e.message || "فشل في الإضافة");
    }
    setCreating(false);
  };

  const handleDeleteMember = async (id: string, name: string) => {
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

  const getMemberSessions = (memberId: string) =>
    sessions.filter((s) => s.member_id === memberId);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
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

      {showAddForm && (
        <Card className="p-4 space-y-3 border-accent/50">
          <h3 className="text-xs font-bold text-foreground">إضافة عضو جديد</h3>
          <div className="space-y-2">
            <div>
              <Label className="text-[11px]">الاسم</Label>
              <Input
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="أدخل اسم العضو"
                className="h-9 text-sm"
              />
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
                const memberName = members.find((m) => m.id === s.member_id)?.name || "غير معروف";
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
        {members.map((m) => (
          <Card key={m.id} className="p-3 flex items-center gap-3">
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground truncate">{m.name}</p>
              <p className="text-[10px] text-muted-foreground">
                انضم: {format(new Date(m.created_at), "yyyy/MM/dd")}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Badge className={`text-[10px] ${roleColorMap[m.role] || "bg-muted text-muted-foreground"}`}>
                {roleLabelMap[m.role] || m.role}
              </Badge>

              <Select
                value={m.role}
                onValueChange={(v) => handleRoleChange(m.id, v)}
              >
                <SelectTrigger className="h-7 w-20 text-[10px]">
                  <SelectValue placeholder="تغيير" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">مدير</SelectItem>
                  <SelectItem value="supervisor">مشرف</SelectItem>
                  <SelectItem value="engineer">مهندس</SelectItem>
                </SelectContent>
              </Select>

              <Button
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-destructive hover:text-destructive"
                onClick={() => handleDeleteMember(m.id, m.name)}
              >
                <UserX className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
