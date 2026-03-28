import { useState, useRef, useCallback } from "react";
import { format } from "date-fns";
import { CalendarIcon, CheckCircle2, RotateCcw } from "lucide-react";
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
import { toast } from "sonner";

const PRODUCTS = [
  "Croissant",
  "Baguette",
  "Brioche",
  "Danish Pastry",
  "Sourdough Loaf",
  "Ciabatta",
  "Pita Bread",
  "Focaccia",
];

const STAGES = ["Dough", "After Baking", "After Filling"] as const;
const SHIFTS = ["Morning", "Evening"] as const;

interface FormData {
  date: Date | undefined;
  shift: string;
  engineer: string;
  product: string;
  stage: string;
  readings: string[];
}

const initialForm: FormData = {
  date: new Date(),
  shift: "",
  engineer: "",
  product: "",
  stage: "",
  readings: Array(12).fill(""),
};

export default function ProductionForm() {
  const [form, setForm] = useState<FormData>({ ...initialForm });
  const [submitted, setSubmitted] = useState(false);
  const readingRefs = useRef<(HTMLInputElement | null)[]>([]);

  const setField = useCallback(
    <K extends keyof FormData>(key: K, value: FormData[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const setReading = useCallback((index: number, value: string) => {
    // Allow only numbers and decimal point
    if (value !== "" && !/^\d*\.?\d*$/.test(value)) return;
    setForm((prev) => {
      const readings = [...prev.readings];
      readings[index] = value;
      return { ...prev, readings };
    });
  }, []);

  const handleReadingKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number
  ) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const next = readingRefs.current[index + 1];
      if (next) next.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.date || !form.shift || !form.engineer || !form.product || !form.stage) {
      toast.error("Please fill in all required fields.");
      return;
    }
    const filledReadings = form.readings.filter((r) => r !== "");
    if (filledReadings.length === 0) {
      toast.error("Please enter at least one reading.");
      return;
    }

    // In a real app, this would save to a database
    console.log("Submitted:", {
      ...form,
      readings: form.readings.map((r) => (r ? parseFloat(r) : null)),
    });

    setSubmitted(true);
    setTimeout(() => {
      setSubmitted(false);
      // Keep date, shift, engineer for repeated entries
      setForm((prev) => ({
        ...initialForm,
        date: prev.date,
        shift: prev.shift,
        engineer: prev.engineer,
      }));
    }, 1200);
  };

  const handleReset = () => {
    setForm({ ...initialForm });
  };

  if (submitted) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 animate-in fade-in">
        <CheckCircle2 className="h-16 w-16 text-success" />
        <p className="text-lg font-semibold text-foreground">Record Saved!</p>
        <p className="text-sm text-muted-foreground">Preparing next entry…</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Row 1: Date + Shift */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Date
          </Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "w-full justify-start text-left font-normal h-11",
                  !form.date && "text-muted-foreground"
                )}
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {form.date ? format(form.date, "dd MMM yyyy") : "Select"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={form.date}
                onSelect={(d) => setField("date", d)}
                initialFocus
                className="p-3 pointer-events-auto"
              />
            </PopoverContent>
          </Popover>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Shift
          </Label>
          <Select value={form.shift} onValueChange={(v) => setField("shift", v)}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              {SHIFTS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Engineer */}
      <div className="space-y-1.5">
        <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Engineer Name
        </Label>
        <Input
          className="h-11"
          placeholder="e.g. Ahmed K."
          value={form.engineer}
          onChange={(e) => setField("engineer", e.target.value)}
          maxLength={100}
        />
      </div>

      {/* Product + Stage */}
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Product
          </Label>
          <Select value={form.product} onValueChange={(v) => setField("product", v)}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              {PRODUCTS.map((p) => (
                <SelectItem key={p} value={p}>
                  {p}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Stage
          </Label>
          <Select value={form.stage} onValueChange={(v) => setField("stage", v)}>
            <SelectTrigger className="h-11">
              <SelectValue placeholder="Select" />
            </SelectTrigger>
            <SelectContent>
              {STAGES.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Divider */}
      <div className="flex items-center gap-2 pt-2">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs font-bold uppercase tracking-widest text-accent">
          Readings (grams)
        </span>
        <div className="h-px flex-1 bg-border" />
      </div>

      {/* 12 Readings in a 3-column grid */}
      <div className="grid grid-cols-3 gap-2.5">
        {Array.from({ length: 12 }, (_, i) => (
          <div key={i} className="space-y-1">
            <Label className="text-[11px] font-medium text-muted-foreground">
              R{i + 1}
            </Label>
            <Input
              ref={(el) => { readingRefs.current[i] = el; }}
              className="h-11 text-center font-mono tabular-nums"
              inputMode="decimal"
              placeholder="0.0"
              value={form.readings[i]}
              onChange={(e) => setReading(i, e.target.value)}
              onKeyDown={(e) => handleReadingKeyDown(e, i)}
              maxLength={10}
            />
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex gap-3 pt-2">
        <Button type="submit" className="flex-1 h-12 text-base font-semibold">
          Save Record
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-12 px-4"
          onClick={handleReset}
        >
          <RotateCcw className="h-4 w-4" />
        </Button>
      </div>
    </form>
  );
}
