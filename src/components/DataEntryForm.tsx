import { Suspense, useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Plus, Search, Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command-lazy";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar-lazy";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Product, ShiftType, Draft } from "@/types";
import { getAvailableStages } from "@/data/products";
import { getDraftStats } from "@/hooks/useDrafts";
import ReadingsGrid from "./ReadingsGrid";
import DraftStatsDisplay from "./DraftStats";
import DraftList from "./DraftList";
import { toast } from "sonner";

interface DataEntryFormProps {
  products: Product[];
  drafts: Draft[];
  stageLabels: Record<string, string>;
  onCreateDraft: (productId: string, stage: string, date: string, shift: ShiftType, engineer: string) => Draft;
  onUpdateReading: (draftId: string, index: number, value: number | null) => void;
  onUpdateMeta: (draftId: string, updates: Partial<Pick<Draft, "date" | "shift" | "engineer">>) => void;
  onDeleteDraft: (draftId: string) => void;
  onSubmitDraft: (draft: Draft) => Promise<void>;
}

export default function DataEntryForm({
  products,
  drafts,
  stageLabels,
  onCreateDraft,
  onUpdateReading,
  onUpdateMeta,
  onDeleteDraft,
  onSubmitDraft,
}: DataEntryFormProps) {
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [newDate, setNewDate] = useState<Date>(new Date());
  const [newShift, setNewShift] = useState<ShiftType>("صباحي");
  const [newEngineer, setNewEngineer] = useState("");
  const [newProduct, setNewProduct] = useState("");
  const [newStage, setNewStage] = useState("");

  const activeDraft = drafts.find((d) => d.id === activeDraftId) ?? null;
  const selectedProduct = newProduct ? products.find((p) => p.id === newProduct) : undefined;
  const availableStages = selectedProduct ? getAvailableStages(selectedProduct, stageLabels) : [];

  const handleCreate = () => {
    if (!newEngineer.trim()) {
      toast.error("أدخل اسم المهندس");
      return;
    }
    if (!newProduct) {
      toast.error("اختر الصنف");
      return;
    }
    if (!newStage) {
      toast.error("اختر المرحلة");
      return;
    }
    // Store the day the engineer picked, in local time. toISOString() used to
    // send local midnight as the previous day for any timezone east of UTC.
    const draft = onCreateDraft(
      newProduct,
      newStage,
      format(newDate, "yyyy-MM-dd"),
      newShift,
      newEngineer.trim()
    );
    setActiveDraftId(draft.id);
    toast.success("تم إنشاء المسودة");
  };

  const handleSubmit = async () => {
    if (!activeDraft || saving) return;
    const stats = getDraftStats(activeDraft, products);
    if (stats.filledCount < 12) {
      toast.error(`أكمل جميع القراءات (${stats.filledCount}/12)`);
      return;
    }
    setSaving(true);
    try {
      // Keep the draft until the database confirms the write: a failed insert
      // used to delete the entry and still show a success message.
      await onSubmitDraft(activeDraft);
      onDeleteDraft(activeDraft.id);
      setActiveDraftId(null);
      toast.success("تم تسجيل البيانات!");
    } catch (err) {
      toast.error(
        err instanceof Error && err.message
          ? err.message
          : "تعذر حفظ البيانات — لم يتم الحفظ. حاول مرة أخرى."
      );
    } finally {
      setSaving(false);
    }
  };

  const activeProduct = activeDraft ? products.find((p) => p.id === activeDraft.productId) : undefined;
  const activeRange = activeProduct?.stages[activeDraft?.stage ?? ""];
  const activeStats = activeDraft ? getDraftStats(activeDraft, products) : null;

  return (
    <div className="space-y-5">
      {/* New Draft Creation */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-4">
        <h2 className="text-sm font-bold tracking-wider text-muted-foreground">
          عملية جديدة
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">التاريخ</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start text-start font-normal h-11">
                  <CalendarIcon className="ms-2 h-4 w-4" />
                  {format(newDate, "dd/MM/yyyy")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Suspense fallback={<div className="p-3 text-xs text-muted-foreground">جاري التحميل...</div>}>
                  <Calendar
                    mode="single"
                    selected={newDate}
                    onSelect={(d) => d && setNewDate(d)}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </Suspense>
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">الشيفت</Label>
            <Select value={newShift} onValueChange={(v) => setNewShift(v as ShiftType)}>
              <SelectTrigger className="h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="صباحي">صباحي</SelectItem>
                <SelectItem value="مسائي">مسائي</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-muted-foreground">اسم المهندس</Label>
          <Input
            className="h-11"
            placeholder="مثال: أحمد ك."
            value={newEngineer}
            onChange={(e) => setNewEngineer(e.target.value)}
            maxLength={100}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">الصنف</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  className="w-full justify-between h-11 font-normal"
                >
                  {newProduct
                    ? products.find((p) => p.id === newProduct)?.name
                    : "ابحث عن صنف..."}
                  <ChevronsUpDown className="ms-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
                <Suspense fallback={<div className="p-3 text-xs text-muted-foreground">جاري التحميل...</div>}>
                <Command>
                  <CommandInput placeholder="ابحث عن صنف..." />
                  <CommandList>
                    <CommandEmpty>لا توجد نتائج</CommandEmpty>
                    <CommandGroup>
                      {products.map((p) => (
                        <CommandItem
                          key={p.id}
                          value={p.name}
                          onSelect={() => {
                            setNewProduct(p.id);
                            setNewStage("");
                          }}
                        >
                          <Check
                            className={cn(
                              "ms-2 h-4 w-4",
                              newProduct === p.id ? "opacity-100" : "opacity-0"
                            )}
                          />
                          {p.name}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
                </Suspense>
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">المرحلة</Label>
            <Select value={newStage} onValueChange={setNewStage} disabled={!selectedProduct}>
              <SelectTrigger className="h-11">
                <SelectValue placeholder="اختر" />
              </SelectTrigger>
              <SelectContent>
                {availableStages.map((s) => (
                  <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <Button onClick={handleCreate} className="w-full h-11 font-semibold">
          <Plus className="ms-2 h-4 w-4" />
          إنشاء مسودة
        </Button>
      </div>

      {/* Drafts List */}
      <div className="space-y-2">
        <h2 className="text-sm font-bold tracking-wider text-muted-foreground">
          المسودات النشطة ({drafts.length})
        </h2>
        <DraftList
          drafts={drafts}
          products={products}
          stageLabels={stageLabels}
          activeDraftId={activeDraftId}
          onSelect={setActiveDraftId}
          onDelete={(id) => {
            onDeleteDraft(id);
            if (activeDraftId === id) setActiveDraftId(null);
          }}
        />
      </div>

      {/* Active Draft Editor */}
      {activeDraft && (
        <div className="space-y-4 rounded-lg border border-accent bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-foreground">
                {activeProduct?.name}
              </h2>
              <p className="text-xs text-muted-foreground">
                {stageLabels[activeDraft.stage] ?? activeDraft.stage} · {activeDraft.engineer} · {activeDraft.shift}
              </p>
            </div>
          </div>

          <ReadingsGrid
            key={activeDraft.id}
            readings={activeDraft.readings}
            range={activeRange}
            onReadingChange={(index, value) => onUpdateReading(activeDraft.id, index, value)}
          />

          {activeStats && <DraftStatsDisplay stats={activeStats} />}

          <Button
            onClick={handleSubmit}
            disabled={activeDraft.status !== "completed" || saving}
            className="w-full h-12 text-base font-semibold"
          >
            {saving ? "جاري الحفظ..." : "تسجيل"}
          </Button>
        </div>
      )}
    </div>
  );
}
