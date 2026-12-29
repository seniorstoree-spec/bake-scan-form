import { useState } from "react";
import { Stage } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface StageManagementProps {
  stages: Stage[];
  onAdd: (name: string, label: string) => Promise<void>;
  onUpdate: (id: string, label: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export default function StageManagement({ stages, onAdd, onUpdate, onDelete }: StageManagementProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingStage, setEditingStage] = useState<Stage | null>(null);
  const [formName, setFormName] = useState("");
  const [formLabel, setFormLabel] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const openAdd = () => {
    setEditingStage(null);
    setFormName("");
    setFormLabel("");
    setDialogOpen(true);
  };

  const openEdit = (stage: Stage) => {
    setEditingStage(stage);
    setFormName(stage.name);
    setFormLabel(stage.label);
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!formLabel.trim()) {
      toast.error("أدخل اسم المرحلة");
      return;
    }
    try {
      if (editingStage) {
        await onUpdate(editingStage.id, formLabel.trim());
        toast.success("تم تعديل المرحلة");
      } else {
        if (!formName.trim()) {
          toast.error("أدخل الرمز الإنجليزي للمرحلة");
          return;
        }
        const nameClean = formName.trim().toLowerCase().replace(/\s+/g, "_");
        if (stages.some((s) => s.name === nameClean)) {
          toast.error("هذا الرمز موجود بالفعل");
          return;
        }
        await onAdd(nameClean, formLabel.trim());
        toast.success("تم إضافة المرحلة");
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error("حدث خطأ أثناء الحفظ");
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await onDelete(deleteId);
      toast.success("تم حذف المرحلة");
      setDeleteId(null);
    } catch {
      toast.error("لا يمكن حذف مرحلة مرتبطة بأصناف");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold tracking-wider text-muted-foreground">
          المراحل ({stages.length})
        </h2>
        <Button onClick={openAdd} size="sm" className="font-semibold">
          <Plus className="ms-1 h-4 w-4" />
          إضافة مرحلة
        </Button>
      </div>

      {stages.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8 text-center">
          <p className="text-sm text-muted-foreground">لا توجد مراحل</p>
        </div>
      ) : (
        <div className="space-y-2">
          {stages.map((stage) => (
            <div key={stage.id} className="rounded-lg border border-border bg-card p-3 flex items-center justify-between">
              <div>
                <p className="font-bold text-foreground">{stage.label}</p>
                <p className="text-xs text-muted-foreground">{stage.name}</p>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(stage)}>
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteId(stage.id)}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-sm" dir="rtl">
          <DialogHeader>
            <DialogTitle>{editingStage ? "تعديل المرحلة" : "إضافة مرحلة جديدة"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {!editingStage && (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-muted-foreground">الرمز (بالإنجليزي)</Label>
                <Input
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="مثال: cooling"
                  className="h-11"
                  dir="ltr"
                />
              </div>
            )}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground">الاسم بالعربي</Label>
              <Input
                value={formLabel}
                onChange={(e) => setFormLabel(e.target.value)}
                placeholder="مثال: تبريد"
                className="h-11"
              />
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleSave} className="w-full h-11 font-semibold">
              {editingStage ? "حفظ التعديلات" : "إضافة المرحلة"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف هذه المرحلة؟ لا يمكن حذف مرحلة مرتبطة بأصناف.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>إلغاء</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
