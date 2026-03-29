import { useRef, memo } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { StageRange, ReadingEntry } from "@/types";
import { format, parseISO } from "date-fns";

interface ReadingsGridProps {
  readings: ReadingEntry[];
  range: StageRange | undefined;
  onReadingChange: (index: number, value: number | null) => void;
}

function ReadingsGridInner({ readings, range, onReadingChange }: ReadingsGridProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (index: number, raw: string) => {
    if (raw === "") {
      onReadingChange(index, null);
      return;
    }
    if (!/^\d*\.?\d*$/.test(raw)) return;
    const num = parseFloat(raw);
    if (!isNaN(num)) {
      onReadingChange(index, num);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "Enter") {
      e.preventDefault();
      refs.current[index + 1]?.focus();
    }
  };

  const getStatus = (value: number | null): "normal" | "in-range" | "out-range" => {
    if (value === null || !range) return "normal";
    return value >= range.min && value <= range.max ? "in-range" : "out-range";
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs font-bold tracking-widest text-accent">
          القراءات (جرام)
        </span>
        <div className="h-px flex-1 bg-border" />
      </div>

      {range && (
        <p className="text-center text-xs text-muted-foreground">
          الرنج: <span className="font-semibold text-foreground">{range.min}جم – {range.max}جم</span>
        </p>
      )}

      <div className="grid grid-cols-3 gap-2.5">
        {Array.from({ length: 12 }, (_, i) => {
          const entry = readings[i];
          const status = getStatus(entry?.value ?? null);
          return (
            <div key={i} className="space-y-1">
              <Label className="text-[11px] font-medium text-muted-foreground">
                ق{i + 1}
              </Label>
              <Input
                ref={(el) => { refs.current[i] = el; }}
                className={cn(
                  "h-11 text-center font-mono tabular-nums transition-colors",
                  status === "in-range" && "border-success bg-success/10 text-success",
                  status === "out-range" && "border-destructive bg-destructive/10 text-destructive"
                )}
                inputMode="decimal"
                placeholder="0.0"
                value={entry?.value !== null && entry?.value !== undefined ? String(entry.value) : ""}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, i)}
                maxLength={10}
              />
              {entry?.timestamp && (
                <p className="text-[9px] text-muted-foreground text-center">
                  {format(parseISO(entry.timestamp), "hh:mm a")}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const ReadingsGrid = memo(ReadingsGridInner);
export default ReadingsGrid;
