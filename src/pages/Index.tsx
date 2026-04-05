import { useState, useMemo, useCallback } from "react";
import { ClipboardList, BarChart3, PenLine, Package, FileText, Settings2, Archive, LogOut, Users } from "lucide-react";
import { useDrafts } from "@/hooks/useDrafts";
import { useRecords } from "@/hooks/useRecords";
import { useProducts } from "@/hooks/useProducts";
import { useStages } from "@/hooks/useStages";
import { useAuth } from "@/hooks/useAuth";
import DataEntryForm from "@/components/DataEntryForm";
import Dashboard from "@/components/Dashboard";
import ProductManagement from "@/components/ProductManagement";
import ReportsView from "@/components/ReportsView";
import StageManagement from "@/components/StageManagement";
import ProductionArchive from "@/components/ProductionArchive";
import UserManagement from "@/components/UserManagement";
import { cn } from "@/lib/utils";
import { ReportFilters } from "@/types";

type Tab = "entry" | "products" | "reports" | "dashboard" | "stages" | "archive" | "users";

const defaultFilters: ReportFilters = {
  dateFrom: "",
  dateTo: "",
  productId: "",
  stage: "",
  shift: "",
};

const Index = () => {
  const { profile, role, signOut, isAdmin, isViewer } = useAuth();
  const defaultTab: Tab = isViewer ? "reports" : "entry";
  const [tab, setTab] = useState<Tab>(defaultTab);
  const [reportFilters, setReportFilters] = useState<ReportFilters>(defaultFilters);
  const { drafts, createDraft, updateReading, updateDraftMeta, deleteDraft } = useDrafts();
  const { records, submitDraft } = useRecords();
  const { products, addProduct, updateProduct, deleteProduct } = useProducts();
  const { stages, addStage, updateStage, deleteStage, getStageLabel } = useStages();

  const stageLabels = useMemo(() => {
    const map: Record<string, string> = {};
    stages.forEach((s) => { map[s.name] = s.label; });
    return map;
  }, [stages]);

  const navigateToReports = useCallback((filters?: Partial<ReportFilters>) => {
    if (filters) {
      setReportFilters((prev) => ({ ...prev, ...filters }));
    }
    setTab("reports");
  }, []);

  const allTabs: { key: Tab; label: string; icon: React.ReactNode; roles?: string[] }[] = [
    { key: "entry", label: "إدخال", icon: <PenLine className="h-4 w-4" />, roles: ["admin", "engineer"] },
    { key: "products", label: "الأصناف", icon: <Package className="h-4 w-4" />, roles: ["admin"] },
    { key: "stages", label: "المراحل", icon: <Settings2 className="h-4 w-4" />, roles: ["admin"] },
    { key: "reports", label: "التقارير", icon: <FileText className="h-4 w-4" /> },
    { key: "archive", label: "أرشيف الجودة", icon: <Archive className="h-4 w-4" /> },
    { key: "dashboard", label: "لوحة التحكم", icon: <BarChart3 className="h-4 w-4" /> },
    { key: "users", label: "المستخدمون", icon: <Users className="h-4 w-4" />, roles: ["admin"] },
  ];

  const tabs = allTabs.filter((t) => !t.roles || (role && t.roles.includes(role)));

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-border bg-primary px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <ClipboardList className="h-5 w-5 text-accent" />
          <h1 className="text-base font-bold tracking-tight text-primary-foreground">
            نظام جودة الإنتاج
          </h1>
          {profile?.full_name && (
            <span className="text-[10px] text-primary-foreground/70">{profile.full_name}</span>
          )}
          {drafts.length > 0 && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
              {drafts.length} مسودة
            </span>
          )}
          <button onClick={signOut} className="mr-auto text-primary-foreground/70 hover:text-primary-foreground">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Tab Bar */}
      <div className="sticky top-[53px] z-10 border-b border-border bg-card">
        <div className="mx-auto flex max-w-lg">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "flex flex-1 items-center justify-center gap-1 py-3 text-[11px] font-semibold transition-colors",
                tab === t.key
                  ? "border-b-2 border-accent text-accent"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <main className="mx-auto max-w-lg px-4 py-5">
        {tab === "entry" ? (
          <DataEntryForm
            products={products}
            drafts={drafts}
            stageLabels={stageLabels}
            onCreateDraft={createDraft}
            onUpdateReading={updateReading}
            onUpdateMeta={updateDraftMeta}
            onDeleteDraft={deleteDraft}
            onSubmitDraft={(draft) => submitDraft(draft, products)}
          />
        ) : tab === "products" ? (
          <ProductManagement
            products={products}
            stages={stages}
            stageLabels={stageLabels}
            onAdd={addProduct}
            onUpdate={updateProduct}
            onDelete={deleteProduct}
          />
        ) : tab === "stages" ? (
          <StageManagement
            stages={stages}
            onAdd={addStage}
            onUpdate={updateStage}
            onDelete={deleteStage}
          />
        ) : tab === "reports" ? (
          <ReportsView
            records={records}
            products={products}
            stageLabels={stageLabels}
            filters={reportFilters}
            onFilterChange={setReportFilters}
          />
        ) : tab === "archive" ? (
          <ProductionArchive />
        ) : tab === "users" ? (
          <UserManagement />
        ) : (
          <Dashboard
            records={records}
            products={products}
            stageLabels={stageLabels}
            onNavigateToReports={navigateToReports}
          />
        )}
      </main>
    </div>
  );
};

export default Index;
