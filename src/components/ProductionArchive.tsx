import { useState, useMemo } from "react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";
import { Archive, CalendarIcon, Search, ChevronDown, ChevronUp, User, Layers, Trash2 } from "lucide-react";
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

      {/* Stats */}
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

      {/* Readings */}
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
  const [selectedProduct, setSelectedProduct] = useState("");
  const [selectedShift, setSelectedShift] = useState("");
  const [productSearchOpen, setProductSearchOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const stageLabels = useMemo(() => {
    const map: Record<string, string> = {};
    stages.forEach((s) => { map[s.name] = s.label; });
    return map;
  }, [stages]);

  const allProductNames = useMemo(() => {
    return products.map((p) => p.name).sort();
  }, [products]);

  const filteredEntries = useMemo(() => {
    return entries.filter((e) => {
      if (selectedProduct && e.product_name !== selectedProduct) return false;
      if (selectedShift && e.shift !== selectedShift) return false;
      if (dateFrom && e.production_date < format(dateFrom, "yyyy-MM-dd")) return false;
      if (dateTo && e.production_date > format(dateTo, "yyyy-MM-dd")) return false;
      return true;
    });
  }, [entries, selectedProduct, selectedShift, dateFrom, dateTo]);

  const hasFilters = selectedProduct || selectedShift || dateFrom || dateTo;

  const clearFilters = () => {
    setSelectedProduct("");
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

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filteredEntries>();
    filteredEntries.forEach((e) => {
      const arr = map.get(e.production_date) || [];
      arr.push(e);
      map.set(e.production_date, arr);
    });
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filteredEntries]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Archive className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-bold text-muted-foreground">أرشيف تقارير الجودة</h2>
        </div>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8 text-xs text-muted-foreground hover:text-destructive">
            مسح الفلاتر
          </Button>
        )}
      </div>

      {/* Filters */}
      <div className="space-y-2">
        <Popover open={productSearchOpen} onOpenChange={setProductSearchOpen}>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="w-full justify-between text-xs h-9">
              <div className="flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5" />
                {selectedProduct || "بحث عن صنف..."}
              </div>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-full p-0" align="start">
            <Command>
              <CommandInput placeholder="اكتب اسم الصنف..." className="text-xs" />
              <CommandList>
                <CommandEmpty className="py-3 text-xs text-center text-muted-foreground">لا توجد نتائج</CommandEmpty>
                <CommandGroup>
                  <CommandItem onSelect={() => { setSelectedProduct(""); setProductSearchOpen(false); }} className="text-xs">الكل</CommandItem>
                  {allProductNames.map((name) => (
                    <CommandItem key={name} onSelect={() => { setSelectedProduct(name); setProductSearchOpen(false); }} className="text-xs">{name}</CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>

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

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-lg border border-border bg-card p-2.5 text-center">
          <p className="text-[10px] text-muted-foreground font-semibold">إجمالي السجلات</p>
          <p className="text-lg font-bold text-foreground">{filteredEntries.length}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-2.5 text-center">
          <p className="text-[10px] text-muted-foreground font-semibold">أصناف مختلفة</p>
          <p className="text-lg font-bold text-foreground">{new Set(filteredEntries.map((e) => e.product_name)).size}</p>
        </div>
        <div className="rounded-lg border border-border bg-card p-2.5 text-center">
          <p className="text-[10px] text-muted-foreground font-semibold">أيام الإنتاج</p>
          <p className="text-lg font-bold text-foreground">{new Set(filteredEntries.map((e) => e.production_date)).size}</p>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center py-8 text-sm text-muted-foreground">جاري التحميل...</div>
      ) : grouped.length === 0 ? (
        <div className="text-center py-8 space-y-2">
          <Archive className="h-8 w-8 mx-auto text-muted-foreground/40" />
          <p className="text-sm text-muted-foreground">لا توجد بيانات في الأرشيف</p>
        </div>
      ) : (
        <div className="space-y-3">
          {grouped.map(([date, items]) => (
            <div key={date} className="rounded-lg border border-border overflow-hidden">
              <div className="bg-accent/30 px-3 py-2 flex items-center justify-between">
                <span className="text-xs font-bold text-foreground">
                  {format(new Date(date + "T00:00:00"), "EEEE yyyy/MM/dd", { locale: ar })}
                </span>
                <span className="text-[10px] text-muted-foreground">{items.length} صنف</span>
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
                        <span className="text-xs font-semibold text-foreground">{item.product_name}</span>
                        {item.stage && (
                          <span className="text-[10px] text-muted-foreground">({stageLabels[item.stage] || item.stage})</span>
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
      )}
    </div>
  );
}
