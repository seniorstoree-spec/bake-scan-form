import { useState } from "react";
import { Product, StageName, STAGE_LABELS, StageRange } from "@/types";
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
  onAdd: (product: Product) => Promise<void> | void;
  onUpdate: (id: string, product: Product) => Promise<void> | void;
  onDelete: (id: string) => Promise<void> | void;
}

const STAGES: StageName[] = ["dough", "baking", "final"];

interface FormState {
  name: string;
  enabledStages: Record<StageName, boolean>;
  ranges: Record<StageName, { min: string; max: string }>;
}

const emptyForm: FormState = {
  name: "",
  enabledStages: { dough: false, baking: false, final: false },
  ranges: {
    dough: { min: "", max: "" },
    baking: { min: "", max: "" },
    final: { min: "", max: "" },
  },
};

function productToForm(p: Product): FormState {
  return {
    name: p.name,
    enabledStages: {
      dough: !!p.stages.dough,
      baking: !!p.stages.baking,
      final: !!p.stages.final,
    },
    ranges: {
      dough: { min: p.stages.dough?.min?.toString() ?? "", max: p.stages.dough?.max?.toString() ?? "" },
      baking: { min: p.stages.baking?.min?.toString() ?? "", max: p.stages.baking?.max?.toString() ?? "" },
      final: { min: p.stages.final?.min?.toString() ?? "", max: p.stages.final?.max?.toString() ?? "" },
    },
  };
}

export default function ProductManagement({ products, onAdd, onUpdate, onDelete }: ProductManagementProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>({ ...emptyForm });
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...emptyForm, enabledStages: { ...emptyForm.enabledStages }, ranges: { ...emptyForm.ranges } });
    setDialogOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm(productToForm(p));
    setDialogOpen(true);
  };

  const validate = (): boolean => {
    if (!form.name.trim()) {
      toast.error("أدخل اسم الصنف");
      return false;
    }
    const hasStage = STAGES.some((s) => form.enabledStages[s]);
    if (!hasStage) {
      toast.error("فعّل مرحلة واحدة على الأقل");
      return false;
    }
    for (const s of STAGES) {
      if (!form.enabledStages[s]) continue;
      const min = parseFloat(form.ranges[s].min);
      const max = parseFloat(form.ranges[s].max);
      if (isNaN(min) || isNaN(max)) {
        toast.error(`أدخل الرنج لمرحلة ${STAGE_LABELS[s]}`);
        return false;
      }
      if (min >= max) {
        toast.error(`أقل وزن يجب أن يكون أقل من أعلى وزن في ${STAGE_LABELS[s]}`);
        return false;
      }
    }
    return true;
  };

  const handleSave = () => {
    if (!validate()) return;
    const stages: Product["stages"] = {};
    for (const s of STAGES) {
      if (form.enabledStages[s]) {
        stages[s] = { min: parseFloat(form.ranges[s].min), max: parseFloat(form.ranges[s].max) };
      }
    }
    const product: Product = {
      id: editingId ?? crypto.randomUUID(),
      name: form.name.trim(),
      stages,
    };
    if (editingId) {
      onUpdate(editingId, product);
      toast.success("تم تعديل الصنف");
    } else {
      onAdd(product);
      toast.success("تم إضافة الصنف");
    }
    setDialogOpen(false);
  };

  const handleDelete = () => {
    if (deleteId) {
      onDelete(deleteId);
      toast.success("تم حذف الصنف");
      setDeleteId(null);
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
          <Plus className="ml-1 h-4 w-4" />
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
                    {p.stages.dough && (
                      <Badge variant="secondary" className="text-[10px]">عجين: {formatRange(p.stages.dough)}</Badge>
                    )}
                    {p.stages.baking && (
                      <Badge variant="secondary" className="text-[10px]">تسوية: {formatRange(p.stages.baking)}</Badge>
                    )}
                    {p.stages.final && (
                      <Badge variant="secondary" className="text-[10px]">فينش: {formatRange(p.stages.final)}</Badge>
                    )}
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
              {STAGES.map((stage) => (
                <div key={stage} className="rounded-lg border border-border p-3 space-y-2">
                  <div className="flex items-center gap-2">
                    <Checkbox
                      checked={form.enabledStages[stage]}
                      onCheckedChange={(checked) =>
                        setForm({
                          ...form,
                          enabledStages: { ...form.enabledStages, [stage]: !!checked },
                        })
                      }
                    />
                    <span className="text-sm font-semibold">{STAGE_LABELS[stage]}</span>
                  </div>
                  {form.enabledStages[stage] && (
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[10px] text-muted-foreground">أقل وزن</Label>
                        <Input
                          className="h-10"
                          inputMode="decimal"
                          value={form.ranges[stage].min}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              ranges: {
                                ...form.ranges,
                                [stage]: { ...form.ranges[stage], min: e.target.value },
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
                          value={form.ranges[stage].max}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              ranges: {
                                ...form.ranges,
                                [stage]: { ...form.ranges[stage], max: e.target.value },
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
