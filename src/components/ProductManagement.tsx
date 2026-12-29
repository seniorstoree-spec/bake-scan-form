import { useState } from "react";
import { Product, Stage, StageRange } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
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

interface ProductManagementProps {
  products: Product[];
  stages: Stage[];
  stageLabels: Record<string, string>;
  onAdd: (product: Product) => Promise<void> | void;
  onUpdate: (id: string, product: Product) => Promise<void> | void;
  onDelete: (id: string) => Promise<void> | void;
}

interface FormState {
  name: string;
  enabledStages: Record<string, boolean>;
  ranges: Record<string, { min: string; max: string }>;
}

function createEmptyForm(stages: Stage[]): FormState {
  const enabledStages: Record<string, boolean> = {};
  const ranges: Record<string, { min: string; max: string }> = {};
  stages.forEach((s) => {
    enabledStages[s.name] = false;
    ranges[s.name] = { min: "", max: "" };
  });
  return { name: "", enabledStages, ranges };
}

function productToForm(p: Product, stages: Stage[]): FormState {
  const enabledStages: Record<string, boolean> = {};
  const ranges: Record<string, { min: string; max: string }> = {};
  stages.forEach((s) => {
    const range = p.stages[s.name];
    enabledStages[s.name] = !!range;
    ranges[s.name] = {
      min: range?.min?.toString() ?? "",
      max: range?.max?.toString() ?? "",
    };
  });
  return { name: p.name, enabledStages, ranges };
}

export default function ProductManagement({ products, stages, stageLabels, onAdd, onUpdate, onDelete }: ProductManagementProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(createEmptyForm(stages));
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const openAdd = () => {
    setEditingId(null);
    setForm(createEmptyForm(stages));
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm(productToForm(p, stages));
    setDialogOpen(true);
  };

  const validate = (): boolean => {
    if (!form.name.trim()) {
      toast.error("أدخل اسم الصنف");
      return false;
    }
    const hasStage = stages.some((s) => form.enabledStages[s.name]);
    if (!hasStage) {
      toast.error("فعّل مرحلة واحدة على الأقل");
      return false;
    }
    for (const s of stages) {
      if (!form.enabledStages[s.name]) continue;
      const min = parseFloat(form.ranges[s.name].min);
      const max = parseFloat(form.ranges[s.name].max);
      if (isNaN(min) || isNaN(max)) {
        toast.error(`أدخل الرنج لمرحلة ${s.label}`);
        return false;
      }
      if (min >= max) {
        toast.error(`أقل وزن يجب أن يكون أقل من أعلى وزن في ${s.label}`);
        return false;
      }
    }
    return true;
  };

  const handleSave = async () => {
    if (!validate()) return;
    const productStages: Record<string, StageRange> = {};
    for (const s of stages) {
      if (form.enabledStages[s.name]) {
        productStages[s.name] = { min: parseFloat(form.ranges[s.name].min), max: parseFloat(form.ranges[s.name].max) };
      }
    }
    const product: Product = {
      id: editingId ?? crypto.randomUUID(),
      name: form.name.trim(),
      stages: productStages,
    };
    try {
      if (editingId) {
        await onUpdate(editingId, product);
        toast.success("تم تعديل الصنف");
      } else {
        await onAdd(product);
        toast.success("تم إضافة الصنف");
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(
        "تعذر الحفظ: " + (err instanceof Error && err.message ? err.message : "خطأ غير معروف")
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    try {
      await onDelete(deleteId);
      toast.success("تم حذف الصنف");
      setDeleteId(null);
    } catch (err) {
      toast.error(
        "تعذر الحذف: " + (err instanceof Error && err.message ? err.message : "خطأ غير معروف")
      );
    }
  };

  const formatRange = (range?: StageRange) => {
    if (!range) return "—";
    return `${range.min} – ${range.max}`;
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold tracking-wider text-muted-foreground">
          قائمة الأصناف ({products.length})
        </h2>
        <Button onClick={openAdd} size="sm" className="font-semibold">
          <Plus className="ms-1 h-4 w-4" />
          إضافة صنف
        </Button>
      </div>

      {products.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-8 text-center">
          <p className="text-sm text-muted-foreground">لا توجد أصناف</p>
        </div>
      ) : (
        <div className="space-y-2">
          {products.map((p) => (
            <div key={p.id} className="rounded-lg border border-border bg-card p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-foreground">{p.name}</p>
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {Object.entries(p.stages).map(([stageName, range]) => (
                      <Badge key={stageName} variant="secondary" className="text-[10px]">
                        {stageLabels[stageName] ?? stageName}: {formatRange(range)}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(p)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => setDeleteId(p.id)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>{editingId ? "تعديل الصنف" : "إضافة صنف جديد"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-muted-foreground">اسم الصنف</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="مثال: كرواسون"
                className="h-11"
              />
            </div>

            <div className="space-y-3">
              <Label className="text-xs font-semibold text-muted-foreground">المراحل والرنجات (جرام)</Label>
              {stages.map((stage) => (
                <div key={stage.id} className="rounded-lg border border-border p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={form.enabledStages[stage.name] ?? false}
                      onCheckedChange={(checked) =>
                        setForm({
                          ...form,
                          enabledStages: { ...form.enabledStages, [stage.name]: !!checked },
                        })
                      }
                    />
                    <span className="text-sm font-semibold">{stage.label}</span>
                  </div>
                  {form.enabledStages[stage.name] && (
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[10px] text-muted-foreground">أقل وزن</Label>
                        <Input
                          className="h-10"
                          inputMode="decimal"
                          value={form.ranges[stage.name]?.min ?? ""}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              ranges: {
                                ...form.ranges,
                                [stage.name]: { ...form.ranges[stage.name], min: e.target.value },
                              },
                            })
                          }
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] text-muted-foreground">أعلى وزن</Label>
                        <Input
                          className="h-10"
                          inputMode="decimal"
                          value={form.ranges[stage.name]?.max ?? ""}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              ranges: {
                                ...form.ranges,
                                [stage.name]: { ...form.ranges[stage.name], max: e.target.value },
                              },
                            })
                          }
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleSave} className="w-full h-11 font-semibold">
              {editingId ? "حفظ التعديلات" : "إضافة الصنف"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>تأكيد الحذف</AlertDialogTitle>
            <AlertDialogDescription>
              هل أنت متأكد من حذف هذا الصنف؟ لا يمكن التراجع عن هذا الإجراء.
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
