import { SavedReport, ReportFilters } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, BookmarkPlus, FolderOpen } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

interface SavedReportsPanelProps {
  savedReports: SavedReport[];
  currentFilters: ReportFilters;
  onSave: (name: string, filters: ReportFilters) => void;
  onLoad: (filters: ReportFilters) => void;
  onDelete: (id: string) => void;
}

export default function SavedReportsPanel({
  savedReports, currentFilters, onSave, onLoad, onDelete,
}: SavedReportsPanelProps) {
  const [name, setName] = useState("");

  const handleSave = () => {
    if (!name.trim()) {
      toast.error("أدخل اسم التقرير");
      return;
    }
    onSave(name.trim(), currentFilters);
    setName("");
    toast.success("تم حفظ التقرير");
  };

  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-3">
      <h3 className="text-sm font-bold text-muted-foreground">التقارير المحفوظة</h3>

      <div className="flex gap-2">
        <Input
          placeholder="اسم التقرير"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-9 text-sm"
          maxLength={50}
        />
        <Button onClick={handleSave} size="sm" className="h-9 shrink-0">
          <BookmarkPlus className="h-3.5 w-3.5 ml-1" />
          حفظ
        </Button>
      </div>

      {savedReports.length === 0 ? (
        <p className="text-xs text-muted-foreground text-center py-2">
          لا توجد تقارير محفوظة
        </p>
      ) : (
        <div className="space-y-1.5">
          {savedReports.map((report) => (
            <div
              key={report.id}
              className="flex items-center justify-between rounded border border-border/50 p-2"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-foreground truncate">{report.name}</p>
              </div>
              <div className="flex gap-1">
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7"
                  onClick={() => {
                    onLoad(report.filters);
                    toast.success(`تم تحميل: ${report.name}`);
                  }}
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={() => onDelete(report.id)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
