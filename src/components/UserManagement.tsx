import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Trash2, UserPlus, Shield, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import type { Database } from "@/integrations/supabase/types";

type AppRole = Database["public"]["Enums"]["app_role"];

interface UserWithRole {
  userId: string;
  fullName: string;
  email: string;
  role: AppRole | null;
}

const roleLabelMap: Record<AppRole, string> = {
  admin: "مدير",
  engineer: "مهندس",
  viewer: "مشاهد",
};

const roleColorMap: Record<AppRole, string> = {
  admin: "bg-destructive text-destructive-foreground",
  engineer: "bg-primary text-primary-foreground",
  viewer: "bg-muted text-muted-foreground",
};

export default function UserManagement() {
  const [users, setUsers] = useState<UserWithRole[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newFullName, setNewFullName] = useState("");
  const [newRole, setNewRole] = useState<AppRole>("engineer");
  const [creating, setCreating] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      // Fetch profiles and roles
      const [profilesRes, rolesRes] = await Promise.all([
        supabase.from("profiles").select("id, full_name"),
        supabase.from("user_roles").select("user_id, role"),
      ]);

      const profiles = profilesRes.data || [];
      const roles = rolesRes.data || [];

      const roleMap = new Map<string, AppRole>();
      roles.forEach((r) => roleMap.set(r.user_id, r.role));

      const mapped: UserWithRole[] = profiles.map((p) => ({
        userId: p.id,
        fullName: p.full_name || "بدون اسم",
        email: "",
        role: roleMap.get(p.id) || null,
      }));

      setUsers(mapped);
    } catch (e) {
      console.error("Error fetching users:", e);
      toast.error("حدث خطأ في تحميل المستخدمين");
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleRoleChange = async (userId: string, currentRole: AppRole | null, newRole: AppRole) => {
    try {
      if (currentRole) {
        // Delete existing role first
        const { error: deleteError } = await supabase
          .from("user_roles")
          .delete()
          .eq("user_id", userId);
        if (deleteError) throw deleteError;
      }

      // Insert new role
      const { error: insertError } = await supabase
        .from("user_roles")
        .insert({ user_id: userId, role: newRole });
      if (insertError) throw insertError;

      toast.success(`تم تغيير الدور إلى ${roleLabelMap[newRole]}`);
      fetchUsers();
    } catch (e: any) {
      console.error("Error changing role:", e);
      toast.error("فشل في تغيير الدور: " + (e.message || "خطأ غير معروف"));
    }
  };

  const handleCreateUser = async () => {
    if (!newEmail || !newPassword || !newFullName) {
      toast.error("يرجى ملء جميع الحقول");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("كلمة المرور يجب أن تكون 6 أحرف على الأقل");
      return;
    }

    setCreating(true);
    try {
      // Sign up the new user
      const { data, error } = await supabase.auth.signUp({
        email: newEmail,
        password: newPassword,
        options: {
          data: { full_name: newFullName },
        },
      });

      if (error) throw error;

      if (data.user) {
        // Assign role
        const { error: roleError } = await supabase
          .from("user_roles")
          .insert({ user_id: data.user.id, role: newRole });
        if (roleError) {
          console.error("Role assignment error:", roleError);
          toast.warning("تم إنشاء الحساب لكن فشل تعيين الدور");
        }
      }

      toast.success("تم إنشاء الحساب بنجاح - يرجى تأكيد البريد الإلكتروني");
      setNewEmail("");
      setNewPassword("");
      setNewFullName("");
      setNewRole("engineer");
      setShowAddForm(false);
      fetchUsers();
    } catch (e: any) {
      console.error("Error creating user:", e);
      toast.error("فشل في إنشاء الحساب: " + (e.message || "خطأ غير معروف"));
    }
    setCreating(false);
  };

  const handleDeleteRole = async (userId: string) => {
    try {
      const { error } = await supabase
        .from("user_roles")
        .delete()
        .eq("user_id", userId);
      if (error) throw error;
      toast.success("تم إزالة الدور");
      fetchUsers();
    } catch (e: any) {
      toast.error("فشل في إزالة الدور: " + (e.message || ""));
    }
  };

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
        <Button
          size="sm"
          variant={showAddForm ? "outline" : "default"}
          onClick={() => setShowAddForm(!showAddForm)}
          className="h-8 text-xs"
        >
          <UserPlus className="h-3.5 w-3.5 ml-1" />
          {showAddForm ? "إلغاء" : "إضافة مستخدم"}
        </Button>
      </div>

      {/* Add User Form */}
      {showAddForm && (
        <Card className="p-4 space-y-3 border-accent/50">
          <h3 className="text-xs font-bold text-foreground">إنشاء حساب جديد</h3>
          <div className="space-y-2">
            <div>
              <Label className="text-[11px]">الاسم الكامل</Label>
              <Input
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                placeholder="مثال: أحمد محمد"
                className="h-9 text-sm"
                maxLength={100}
              />
            </div>
            <div>
              <Label className="text-[11px]">البريد الإلكتروني</Label>
              <Input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="example@email.com"
                className="h-9 text-sm"
                dir="ltr"
                maxLength={255}
              />
            </div>
            <div>
              <Label className="text-[11px]">كلمة المرور</Label>
              <Input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="6 أحرف على الأقل"
                className="h-9 text-sm"
                dir="ltr"
                maxLength={72}
              />
            </div>
            <div>
              <Label className="text-[11px]">الدور</Label>
              <Select value={newRole} onValueChange={(v) => setNewRole(v as AppRole)}>
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">مدير</SelectItem>
                  <SelectItem value="engineer">مهندس</SelectItem>
                  <SelectItem value="viewer">مشاهد</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={handleCreateUser} disabled={creating} className="w-full h-9 text-sm">
            {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : "إنشاء الحساب"}
          </Button>
        </Card>
      )}

      {/* Users List */}
      <div className="space-y-2">
        <p className="text-[11px] text-muted-foreground font-semibold">
          المستخدمون ({users.length})
        </p>
        {users.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">لا يوجد مستخدمون مسجلون</p>
        ) : (
          users.map((user) => (
            <Card key={user.userId} className="p-3 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-foreground truncate">{user.fullName}</p>
                <p className="text-[10px] text-muted-foreground truncate" dir="ltr">
                  {user.userId.slice(0, 8)}...
                </p>
              </div>

              <div className="flex items-center gap-2">
                {user.role ? (
                  <Badge className={`text-[10px] ${roleColorMap[user.role]}`}>
                    {roleLabelMap[user.role]}
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px]">بدون دور</Badge>
                )}

                <Select
                  value={user.role || ""}
                  onValueChange={(v) => handleRoleChange(user.userId, user.role, v as AppRole)}
                >
                  <SelectTrigger className="h-7 w-24 text-[10px]">
                    <SelectValue placeholder="تعيين" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">مدير</SelectItem>
                    <SelectItem value="engineer">مهندس</SelectItem>
                    <SelectItem value="viewer">مشاهد</SelectItem>
                  </SelectContent>
                </Select>

                {user.role && (
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7 text-destructive hover:text-destructive"
                    onClick={() => handleDeleteRole(user.userId)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
