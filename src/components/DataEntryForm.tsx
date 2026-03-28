import { useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Calendar } from "@/components/ui/calendar";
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
import { PRODUCTS, getProduct, getAvailableStages } from "@/data/products";
import { StageName, ShiftType, Draft, STAGE_LABELS } from "@/types";
import { getDraftStats } from "@/hooks/useDrafts";
import ReadingsGrid from "./ReadingsGrid";
import DraftStatsDisplay from "./DraftStats";
import DraftList from "./DraftList";
import { toast } from "sonner";

interface DataEntryFormProps {
  drafts: Draft[];
  onCreateDraft: (productId: string, stage: StageName, date: string, shift: ShiftType, engineer: string) => Draft;
  onUpdateReading: (draftId: string, index: number, value: number | null) => void;
  onUpdateMeta: (draftId: string, updates: Partial<Pick<Draft, "date" | "shift" | "engineer">>) => void;
  onDeleteDraft: (draftId: string) => void;
  onSubmitDraft: (draft: Draft) => void;
}

export default function DataEntryForm({
  drafts,
  onCreateDraft,
  onUpdateReading,
  onUpdateMeta,
  onDeleteDraft,
  onSubmitDraft,
}: DataEntryFormProps) {
  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState<Date>(new Date());
  const [newShift, setNewShift] = useState<ShiftType>("Morning");
  const [newEngineer, setNewEngineer] = useState("");
  const [newProduct, setNewProduct] = useState("");
  const [newStage, setNewStage] = useState("");

  const activeDraft = drafts.find((d) => d.id === activeDraftId) ?? null;
  const selectedProduct = newProduct ? getProduct(newProduct) : undefined;
  const availableStages = selectedProduct ? getAvailableStages(selectedProduct) : [];

  const handleCreate = () => {
    if (!newEngineer.trim()) {
      toast.error("Enter engineer name");
      return;
    }
    if (!newProduct) {
      toast.error("Select a product");
      return;
    }
    if (!newStage) {
      toast.error("Select a stage");
      return;
    }
    const draft = onCreateDraft(
      newProduct,
      newStage as StageName,
      newDate.toISOString(),
      newShift,
      newEngineer.trim()
    );
    setActiveDraftId(draft.id);
    toast.success("Draft created");
  };

  const handleSubmit = () => {
    if (!activeDraft) return;
    const stats = getDraftStats(activeDraft);
    if (stats.filledCount < 12) {
      toast.error(`Fill all 12 readings (${stats.filledCount}/12 done)`);
      return;
    }
    onSubmitDraft(activeDraft);
    onDeleteDraft(activeDraft.id);
    setActiveDraftId(null);
    toast.success("Record submitted!");
  };

  const activeProduct = activeDraft ? getProduct(activeDraft.productId) : undefined;
  const activeRange = activeProduct?.stages[activeDraft?.stage ?? "dough"];
  const activeStats = activeDraft ? getDraftStats(activeDraft) : null;

  return (
    <div className="space-y-5">
      {/* New Draft Creation */}
      <div className="rounded-lg border border-border bg-card p-4 space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          New Entry
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-full justify-start text-left font-normal h-11">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {format(newDate, "dd MMM yyyy")}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={newDate}
                  onSelect={(d) => d && setNewDate(d)}
                  initialFocus
                  className="p-3 pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Shift</Label>
            <Select value={newShift} onValueChange={(v) => setNewShift(v as ShiftType)}>
              <SelectTrigger className="h-11">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Morning">Morning</SelectItem>
                <SelectItem value="Evening">Evening</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Engineer</Label>
          <Input
            className="h-11"
            placeholder="e.g. Ahmed K."
            value={newEngineer}
            onChange={(e) => setNewEngineer(e.target.value)}
            maxLength={100}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Product</Label>
            <Select
              value={newProduct}
              onValueChange={(v) => {
                setNewProduct(v);
                setNewStage("");
              }}
            >
              <SelectTrigger className="h-11">
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent>
                {PRODUCTS.map((p) => (
                  <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Stage</Label>
            <Select value={newStage} onValueChange={setNewStage} disabled={!selectedProduct}>
              <SelectTrigger className="h-11">
                <SelectValue placeholder="Select" />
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
          <Plus className="mr-2 h-4 w-4" />
          Create Draft
        </Button>
      </div>

      {/* Drafts List */}
      <div className="space-y-2">
        <h2 className="text-sm font-bold uppercase tracking-wider text-muted-foreground">
          Active Drafts ({drafts.length})
        </h2>
        <DraftList
          drafts={drafts}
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
                {STAGE_LABELS[activeDraft.stage]} · {activeDraft.engineer} · {activeDraft.shift}
              </p>
            </div>
          </div>

          <ReadingsGrid
            readings={activeDraft.readings}
            range={activeRange}
            onReadingChange={(index, value) => onUpdateReading(activeDraft.id, index, value)}
          />

          {activeStats && <DraftStatsDisplay stats={activeStats} />}

          <Button
            onClick={handleSubmit}
            disabled={activeDraft.status !== "completed"}
            className="w-full h-12 text-base font-semibold"
          >
            Submit Record
          </Button>
        </div>
      )}
    </div>
  );
}
