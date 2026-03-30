import { Product, ReportFilters } from "@/types";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
  const selectedProduct = products.find((p) => p.id === filters.productId);
  const availableStages = selectedProduct ? getAvailableStages(selectedProduct, stageLabels) : [];

  const update = (key: keyof ReportFilters, value: string) => {
    const next = { ...filters, [key]: value };
    if (key === "productId") next.stage = "";
    onFilterChange(next);
  };

  return (
    <div className="grid grid-cols-2 gap-3 rounded-lg border border-border bg-card p-3">
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">من تاريخ</Label>
        <Input
          type="date"
          value={filters.dateFrom}
          onChange={(e) => update("dateFrom", e.target.value)}
          className="h-10"
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">إلى تاريخ</Label>
        <Input
          type="date"
          value={filters.dateTo}
          onChange={(e) => update("dateTo", e.target.value)}
          className="h-10"
        />
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">الصنف</Label>
        <Select
          value={filters.productId || "all"}
          onValueChange={(v) => update("productId", v === "all" ? "" : v)}
        >
          <SelectTrigger className="h-10"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">الكل</SelectItem>
            {products.map((p) => (
              <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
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
      <div className="col-span-2 space-y-1">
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
