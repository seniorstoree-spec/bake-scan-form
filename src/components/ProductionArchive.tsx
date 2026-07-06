import { useState, useMemo } from "react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { Archive, CalendarIcon, Search, ChevronDown, ChevronUp, User, Layers, Trash2, Folder, ArrowRight, Package } from "lucide-react";
import { useProductionArchive, ArchiveEntry } from "@/hooks/useProductionArchive";
import { useProducts } from "@/hooks/useProducts";
import { useStages } from "@/hooks/useStages";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";

function ArchiveItemDetail({ item, stageLabels }: { item: ArchiveEntry; stageLabels: Record<string, string> }) {
  const stageLabel = item.stage ? (stageLabels[item.stage] || item.stage) : "—";

  return (
    <div className="px-3 py-2.5 bg-muted/40 border-t border-border space-y-2 text-xs">
      <div className="grid grid-cols-2 gap-2">
        <div className="flex items-center gap-1.5">
          <User className="h-3 w-3 text-muted-foreground" />
          <span className="text-muted-foreground">المهندس:</span>
          <span className="font-semibold text-foreground">{item.engineer || "—"}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Layers className="h-3 w-3 text-muted-foreground" />
          <span className="text-muted-foreground">المرحلة:</span>
          <span className="font-semibold text-foreground">{stageLabel}</span>
        </div>
      </div>

      {item.average != null && (
        <div className="grid grid-cols-4 gap-1.5">
          <div className="rounded bg-card border border-border p-1.5 text-center">
            <p className="text-[9px] text-muted-foreground">المتوسط</p>
            <p className="font-bold text-foreground">{item.average}</p>
          </div>
          <div className="rounded bg-card border border-border p-1.5 text-center">
            <p className="text-[9px] text-muted-foreground">الأقل</p>
            <p className="font-bold text-foreground">{item.min_value ?? "—"}</p>
          </div>
          <div className="rounded bg-card border border-border p-1.5 text-center">
            <p className="text-[9px] text-muted-foreground">الأعلى</p>
            <p className="font-bold text-foreground">{item.max_value ?? "—"}</p>
          </div>
          <div className="rounded bg-card border border-border p-1.5 text-center">
            <p className="text-[9px] text-muted-foreground">خارج النطاق</p>
            <p className={cn("font-bold", (item.out_of_range ?? 0) > 0 ? "text-destructive" : "text-foreground")}>
              {item.out_of_range ?? 0}
            </p>
          </div>
        </div>
      )}

      {item.readings && item.readings.length > 0 && (
        <div>
          <p className="text-[10px] text-muted-foreground font-semibold mb-1">القراءات:</p>
          <div className="grid grid-cols-4 gap-1">
            {item.readings.map((r, i) => (
              <div key={i} className="rounded bg-card border border-border px-1.5 py-1 text-center">
                <span className="text-[10px] font-mono font-bold text-foreground">{r.value}</span>
                {r.timestamp && (
                  <p className="text-[8px] text-muted-foreground">
                    {format(new Date(r.timestamp), "HH:mm")}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ProductionArchive() {
  const { entries, loading } = useProductionArchive();
  const { products } = useProducts();
  const { stages } = useStages();
  const { isAdmin } = useAuth();
  const [dateFrom, setDateFrom] = useState<Date | undefined>();
  const [dateTo, setDateTo] = useState<Date | undefined>();
  const [selectedShift, setSelectedShift] = useState("");
  const [openedFolder, setOpenedFolder] = useState<string | null>(null);
  const [folderSearch, setFolderSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const stageLabels = useMemo(() => {
    const map: Record<string, string> = {};
    stages.forEach((s) => { map[s.name] = s.label; });
    return map;
  }, [stages]);

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      if (selectedShift && e.shift !== selectedShift) return false;
      if (dateFrom && e.production_date < format(dateFrom, "yyyy-MM-dd")) return false;
      if (dateTo && e.production_date > format(dateTo, "yyyy-MM-dd")) return false;
      return true;
    });
  }, [entries, selectedShift, dateFrom, dateTo]);

  const hasFilters = selectedShift || dateFrom || dateTo;

  const clearFilters = () => {
    setSelectedShift("");
    setDateFrom(undefined);
    setDateTo(undefined);
  };

  const handleDelete = async (id: string) => {
    const { error } = await supabase.from("production_archive").delete().eq("id", id);
    if (error) {
      toast.error("فشل الحذف: " + error.message);
    } else {
      toast.success("تم حذف السجل بنجاح");
      setExpandedId(null);
    }
  };

  // Group entries by product folder
  const folders = useMemo(() => {
    const map = new Map<string, ArchiveEntry[]>();
    filteredEntries.forEach((e) => {
      const arr = map.get(e.product_name) || [];
      arr.push(e);
      map.set(e.product_name, arr);
    });
    // Ensure every product has a folder (even empty)
    products.forEach((p) => {
      if (!map.has(p.name)) map.set(p.name, []);
    });
    return Array.from(map.entries())
      .filter(([name]) => name.toLowerCase().includes(folderSearch.toLowerCase()))
      .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0], "ar"));
  }, [filteredEntries, products, folderSearch]);

  const openedFolderEntries = useMemo(() => {
    if (!openedFolder) return [];
    return filteredEntries
      .filter((e) => e.product_name === openedFolder)
      .sort((a, b) => b.production_date.localeCompare(a.production_date));
  }, [openedFolder, filteredEntries]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, ArchiveEntry[]>();
    openedFolderEntries.forEach((e) => {
      const arr = map.get(e.production_date) || [];
      arr.push(e);
      map.set(e.production_date, arr);
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [openedFolderEntries]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Archive className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-bold text-muted-foreground">
            {openedFolder ? `أرشيف: ${openedFolder}` : "أرشيف تقارير الجودة"}
          </h2>
        </div>
        {openedFolder ? (
          <Button variant="ghost" size="sm" onClick={() => { setOpenedFolder(null); setExpandedId(null); }} className="h-8 text-xs gap-1">
            <ArrowRight className="h-3.5 w-3.5" />
            رجوع للفولدرات
          </Button>
        ) : hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8 text-xs text-muted-foreground hover:text-destructive">
            مسح الفلاتر
          </Button>
        )}
      </div>

      {/* Filters */}
      {!openedFolder && (
        <div className="space-y-2">
          <div className="relative">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <input
              type="text"
              placeholder="بحث عن فولدر صنف..."
              value={folderSearch}
              onChange={(e) => setFolderSearch(e.target.value)}
              className="w-full h-9 pr-9 pl-3 text-xs rounded-md border border-input bg-background"
            />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <Select value={selectedShift || "all"} onValueChange={(v) => setSelectedShift(v === "all" ? "" : v)}>
              <SelectTrigger className="h-9 text-xs"><SelectValue placeholder="الوردية" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">الكل</SelectItem>
                <SelectItem value="صباحي" className="text-xs">صباحي</SelectItem>
                <SelectItem value="مسائي" className="text-xs">مسائي</SelectItem>
              </SelectContent>
            </Select>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className={cn("h-9 text-xs justify-start", !dateFrom && "text-muted-foreground")}>
                  <CalendarIcon className="h-3 w-3 ml-1" />
                  {dateFrom ? format(dateFrom, "MM/dd") : "من"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={dateFrom} onSelect={setDateFrom} className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>

            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className={cn("h-9 text-xs justify-start", !dateTo && "text-muted-foreground")}>
                  <CalendarIcon className="h-3 w-3 ml-1" />
                  {dateTo ? format(dateTo, "MM/dd") : "إلى"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={dateTo} onSelect={setDateTo} className="p-3 pointer-events-auto" />
              </PopoverContent>
            </Popover>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-border bg-card p-2.5 text-center">
          <p className="text-[10px] text-muted-foreground font-semibold">إجمالي السجلات</p>
          <p className="text-lg font-bold text-foreground">
            {openedFolder ? openedFolderEntries.length : filteredEntries.length}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-2.5 text-center">
          <p className="text-[10px] text-muted-foreground font-semibold">
            {openedFolder ? "أيام إنتاج الصنف" : "أصناف بها بيانات"}
          </p>
          <p className="text-lg font-bold text-foreground">
            {openedFolder
              ? new Set(openedFolderEntries.map((e) => e.production_date)).size
              : new Set(filteredEntries.map((e) => e.product_name)).size}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-card p-2.5 text-center">
          <p className="text-[10px] text-muted-foreground font-semibold">
            {openedFolder ? "خارج النطاق" : "إجمالي الفولدرات"}
          </p>
          <p className={cn("text-lg font-bold", openedFolder && openedFolderEntries.reduce((s, e) => s + (e.out_of_range ?? 0), 0) > 0 ? "text-destructive" : "text-foreground")}>
            {openedFolder
              ? openedFolderEntries.reduce((s, e) => s + (e.out_of_range ?? 0), 0)
              : folders.length}
          </p>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center py-8 text-sm text-muted-foreground">جاري التحميل...</div>
      ) : !openedFolder ? (
        // Folder grid
        folders.length === 0 ? (
          <div className="text-center py-8 space-y-2">
            <Folder className="h-8 w-8 mx-auto text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">لا توجد فولدرات</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {folders.map(([name, items]) => {
              const totalOOR = items.reduce((s, e) => s + (e.out_of_range ?? 0), 0);
              const isEmpty = items.length === 0;
              return (
                <button
                  key={name}
                  onClick={() => !isEmpty && setOpenedFolder(name)}
                  disabled={isEmpty}
                  className={cn(
                    "group rounded-lg border p-3 text-right transition-all",
                    isEmpty
                      ? "border-dashed border-border/60 bg-muted/20 opacity-60 cursor-not-allowed"
                      : "border-border bg-card hover:border-accent hover:shadow-md hover:bg-accent/5"
                  )}
                >
                  <div className="flex items-start justify-between mb-2">
                    <Folder className={cn(
                      "h-6 w-6",
                      isEmpty ? "text-muted-foreground/40" : "text-accent fill-accent/20 group-hover:fill-accent/40"
                    )} />
                    <span className={cn(
                      "text-[10px] font-bold px-1.5 py-0.5 rounded",
                      isEmpty ? "bg-muted text-muted-foreground" : "bg-accent/10 text-accent"
                    )}>
                      {items.length} سجل
                    </span>
                  </div>
                  <p className="text-xs font-bold text-foreground line-clamp-2 mb-1">{name}</p>
                  {totalOOR > 0 && (
                    <p className="text-[10px] text-destructive font-semibold">⚠ {totalOOR} خارج النطاق</p>
                  )}
                  {isEmpty && (
                    <p className="text-[10px] text-muted-foreground">فولدر فارغ</p>
                  )}
                </button>
              );
            })}
          </div>
        )
      ) : (
        // Opened folder: show entries grouped by date
        groupedByDate.length === 0 ? (
          <div className="text-center py-8 space-y-2">
            <Package className="h-8 w-8 mx-auto text-muted-foreground/40" />
            <p className="text-sm text-muted-foreground">لا توجد بيانات لهذا الصنف</p>
          </div>
        ) : (
          <div className="space-y-3">
            {groupedByDate.map(([date, items]) => (
              <div key={date} className="rounded-lg border border-border overflow-hidden">
                <div className="bg-accent/30 px-3 py-2 flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground">
                    {format(new Date(date + "T00:00:00"), "EEEE yyyy/MM/dd", { locale: ar })}
                  </span>
                  <span className="text-[10px] text-muted-foreground">{items.length} سجل</span>
                </div>
                <div className="divide-y divide-border">
                  {items.map((item) => (
                    <div key={item.id}>
                      <button
                        onClick={() => setExpandedId(expandedId === item.id ? null : item.id)}
                        className="w-full px-3 py-2 flex items-center justify-between hover:bg-muted/30 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "text-[10px] font-bold px-1.5 py-0.5 rounded",
                            item.shift === "صباحي"
                              ? "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400"
                              : "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-400"
                          )}>
                            {item.shift}
                          </span>
                          {item.stage && (
                            <span className="text-[10px] text-muted-foreground">{stageLabels[item.stage] || item.stage}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          {item.engineer && (
                            <span className="text-[10px] text-muted-foreground">{item.engineer}</span>
                          )}
                          {expandedId === item.id ? (
                            <ChevronUp className="h-3.5 w-3.5 text-muted-foreground" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                          )}
                        </div>
                      </button>
                      {expandedId === item.id && (
                        <div>
                          <ArchiveItemDetail item={item} stageLabels={stageLabels} />
                          {isAdmin && (
                            <div className="px-3 py-2 bg-muted/40 border-t border-border">
                              <Button
                                variant="destructive"
                                size="sm"
                                className="w-full gap-1.5 text-xs h-8"
                                onClick={() => handleDelete(item.id)}
                              >
                                <Trash2 className="h-3 w-3" />
                                حذف السجل
                              </Button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
