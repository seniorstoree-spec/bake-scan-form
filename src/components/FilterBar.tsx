import { useState } from "react";
import { Product, ReportFilters } from "@/types";
import { format } from "date-fns";
import { CalendarIcon, Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover, PopoverContent, PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { getAvailableStages } from "@/data/products";

interface FilterBarProps {
  filters: ReportFilters;
  products: Product[];
  stageLabels: Record<string, string>;
  onFilterChange: (filters: ReportFilters) => void;
}

export default function FilterBar({ filters, products, stageLabels, onFilterChange }: FilterBarProps) {
  const [productOpen, setProductOpen] = useState(false);
  const selectedProduct = products.find((p) => p.id === filters.productId);
  const availableStages = selectedProduct ? getAvailableStages(selectedProduct, stageLabels) : [];

  const update = (key: keyof ReportFilters, value: string) => {
    const next = { ...filters, [key]: value };
    if (key === "productId") next.stage = "";
    onFilterChange(next);
  };

  const dateFrom = filters.dateFrom ? new Date(filters.dateFrom + "T00:00:00") : undefined;
  const dateTo = filters.dateTo ? new Date(filters.dateTo + "T00:00:00") : undefined;

  return (
    <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-card p-3">
      {/* Search product - full width */}
      <div className="col-span-2 space-y-1">
        <Label className="text-xs text-muted-foreground">الصنف</Label>
        <Popover open={productOpen} onOpenChange={setProductOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={productOpen}
              className="w-full h-10 justify-between font-normal"
            >
              {selectedProduct ? selectedProduct.name : "ابحث عن صنف..."}
              <ChevronsUpDown className="mr-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
            <Command>
              <CommandInput placeholder="اكتب اسم الصنف..." />
              <CommandList>
                <CommandEmpty>لا توجد نتائج</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="all"
                    onSelect={() => { update("productId", ""); setProductOpen(false); }}
                  >
                    <Check className={cn("ml-2 h-4 w-4", !filters.productId ? "opacity-100" : "opacity-0")} />
                    الكل
                  </CommandItem>
                  {products.map((p) => (
                    <CommandItem
                      key={p.id}
                      value={p.name}
                      onSelect={() => { update("productId", p.id); setProductOpen(false); }}
                    >
                      <Check className={cn("ml-2 h-4 w-4", filters.productId === p.id ? "opacity-100" : "opacity-0")} />
                      {p.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">من تاريخ</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn("w-full h-10 justify-start text-right font-normal", !dateFrom && "text-muted-foreground")}
            >
              <CalendarIcon className="ml-2 h-4 w-4" />
              {dateFrom ? format(dateFrom, "dd/MM/yyyy") : "اختر تاريخ"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dateFrom}
              onSelect={(d) => {
                const v = d ? format(d, "yyyy-MM-dd") : "";
                const next = { ...filters, dateFrom: v };
                if (v && !filters.dateTo) next.dateTo = format(new Date(), "yyyy-MM-dd");
                onFilterChange(next);
              }}
              initialFocus
              className="p-3 pointer-events-auto"
            />
          </PopoverContent>
        </Popover>
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">إلى تاريخ</Label>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn("w-full h-10 justify-start text-right font-normal", !dateTo && "text-muted-foreground")}
            >
              <CalendarIcon className="ml-2 h-4 w-4" />
              {dateTo ? format(dateTo, "dd/MM/yyyy") : "اختر تاريخ"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dateTo}
              onSelect={(d) => update("dateTo", d ? format(d, "yyyy-MM-dd") : "")}
              disabled={(d) => dateFrom ? d < dateFrom : false}
              initialFocus
              className="p-3 pointer-events-auto"
            />
          </PopoverContent>
        </Popover>
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">المرحلة</Label>
        <Select
          value={filters.stage || "all"}
          onValueChange={(v) => update("stage", v === "all" ? "" : v)}
          disabled={!selectedProduct}
        >
          <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">الكل</SelectItem>
            {availableStages.map((s) => (
              <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">الشيفت</Label>
        <Select
          value={filters.shift || "all"}
          onValueChange={(v) => update("shift", v === "all" ? "" : v)}
        >
          <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">الكل</SelectItem>
            <SelectItem value="صباحي">صباحي</SelectItem>
            <SelectItem value="مسائي">مسائي</SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
