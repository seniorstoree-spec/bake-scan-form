import { lazy, Suspense, useState, useMemo, useCallback, useEffect } from "react";
import { ClipboardList, BarChart3, PenLine, Package, FileText, Settings2, Archive, LogOut, Users, AlertTriangle, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useDrafts } from "@/hooks/useDrafts";
import { useRecords } from "@/hooks/useRecords";
import { useProducts } from "@/hooks/useProducts";
import { useStages } from "@/hooks/useStages";
import { useTeamMember } from "@/hooks/useTeamMember";
import DataEntryForm from "@/components/DataEntryForm";
const ChangePasswordDialog = lazy(() => import("@/components/ChangePasswordDialog"));
import { cn } from "@/lib/utils";
import { ReportFilters } from "@/types";
import { toast } from "sonner";

const Dashboard = lazy(() => import("@/components/Dashboard"));
const ProductManagement = lazy(() => import("@/components/ProductManagement"));
const ReportsView = lazy(() => import("@/components/ReportsView"));
const StageManagement = lazy(() => import("@/components/StageManagement"));
const ProductionArchive = lazy(() => import("@/components/ProductionArchive"));
const UserManagement = lazy(() => import("@/components/UserManagement"));

type Tab = "entry" | "products" | "reports" | "dashboard" | "stages" | "archive" | "users";

const defaultFilters: ReportFilters = {
  dateFrom: "",
  dateTo: "",
  productId: "",
  stage: "",
  shift: "",
};

const DRAFT_ALERT_MS = 60 * 60 * 1000; // 1 hour

const Index = () => {
  const { member, logout: memberLogout, isDeveloper, changeOwnPassword } = useTeamMember();
  const [tab, setTab] = useState<Tab>("entry");
  const [reportFilters, setReportFilters] = useState<ReportFilters>(defaultFilters);
  const { drafts, createDraft, updateReading, updateDraftMeta, deleteDraft } = useDrafts();
  const { records, submitDraft, loading: recordsLoading } = useRecords(tab === "reports" || tab === "dashboard");
  const { products, addProduct, updateProduct, deleteProduct } = useProducts();
  const { stages, addStage, updateStage, deleteStage, getStageLabel } = useStages();
  const [alertedDrafts, setAlertedDrafts] = useState<Set<string>>(new Set());

  // Effective user info
  const navigate = useNavigate();
  const userName = member?.name || "";
  const isAdmin = isDeveloper;
  const mustChangePassword = !!member?.must_change_password && !isDeveloper;

  // Draft 1-hour alert
  useEffect(() => {
    if (drafts.length === 0) return;

    const interval = setInterval(() => {
      const now = Date.now();
      drafts.forEach((draft) => {
        const createdTime = new Date(draft.createdAt).getTime();
        if (now - createdTime >= DRAFT_ALERT_MS && !alertedDrafts.has(draft.id)) {
          const productName = products.find((p) => p.id === draft.productId)?.name || "صنف";
          toast.warning(
            `⚠️ تنبيه: الصنف "${productName}" مفتوح منذ أكثر من ساعة. يرجى استكماله.`,
            { duration: 10000, icon: <AlertTriangle className="h-4 w-4" /> }
          );
          setAlertedDrafts((prev) => new Set(prev).add(draft.id));
        }
      });
    }, 60000); // Check every minute

    return () => clearInterval(interval);
  }, [drafts, products, alertedDrafts]);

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

  const handleLogout = async () => {
    await memberLogout();
  };

  const allTabs: { key: Tab; label: string; icon: React.ReactNode; adminOnly?: boolean }[] = [
    { key: "entry", label: "إدخال", icon: <PenLine className="h-4 w-4" /> },
    { key: "products", label: "الأصناف", icon: <Package className="h-4 w-4" />, adminOnly: true },
    { key: "stages", label: "المراحل", icon: <Settings2 className="h-4 w-4" />, adminOnly: true },
    { key: "reports", label: "التقارير", icon: <FileText className="h-4 w-4" /> },
    { key: "archive", label: "أرشيف الجودة", icon: <Archive className="h-4 w-4" /> },
    { key: "dashboard", label: "لوحة التحكم", icon: <BarChart3 className="h-4 w-4" /> },
    { key: "users", label: "المستخدمون", icon: <Users className="h-4 w-4" />, adminOnly: true },
  ];

  const tabs = allTabs.filter((t) => !t.adminOnly || isAdmin);
  const activeTab: Tab = tabs.some((t) => t.key === tab) ? tab : "entry";

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-primary px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <ClipboardList className="h-5 w-5 text-accent" />
          <h1 className="text-base font-bold tracking-tight text-primary-foreground">
            نظام مراقبة الجودة
          </h1>
          {userName && (
            <span className="text-[10px] text-primary-foreground/70">{userName}</span>
          )}
          {drafts.length > 0 && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
              {drafts.length} مسودة
            </span>
          )}
          {isDeveloper ? (
            <button onClick={handleLogout} title="خروج من لوحة الأدمن" className="me-auto text-primary-foreground/70 hover:text-primary-foreground">
              <LogOut className="h-4 w-4" />
            </button>
          ) : (
            <button onClick={() => navigate("/login")} className="me-auto flex items-center gap-1 text-[10px] font-semibold text-primary-foreground/70 hover:text-primary-foreground">
              <ShieldCheck className="h-4 w-4" />
              الأدمن
            </button>
          )}
        </div>
      </header>

      <div className="sticky top-[53px] z-10 border-b border-border bg-card">
        {/* Admin sees seven tabs. Tabs that could not shrink used to overflow the
            row and cut their own labels, so the row wraps into as many lines as it
            needs and every tab keeps its full label at any width. */}
        <div className="mx-auto flex max-w-lg flex-wrap">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "flex grow basis-1/4 min-w-[86px] items-center justify-center gap-1 whitespace-nowrap py-3 text-[11px] font-semibold transition-colors [&>svg]:shrink-0",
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

      <main className="mx-auto max-w-lg px-4 py-5">
        <Suspense fallback={<div className="py-8 text-center text-sm text-muted-foreground">جاري تحميل القسم...</div>}>
        {activeTab === "entry" ? (
          <DataEntryForm
            products={products}
            drafts={drafts}
            stageLabels={stageLabels}
            onCreateDraft={createDraft}
            onUpdateReading={updateReading}
            onUpdateMeta={updateDraftMeta}
            onDeleteDraft={deleteDraft}
            onSubmitDraft={async (draft) => {
              await submitDraft(draft, products);
            }}
          />
        ) : activeTab === "products" && isAdmin ? (
          <ProductManagement
            products={products}
            stages={stages}
            stageLabels={stageLabels}
            onAdd={addProduct}
            onUpdate={updateProduct}
            onDelete={deleteProduct}
          />
        ) : activeTab === "stages" && isAdmin ? (
          <StageManagement
            stages={stages}
            onAdd={addStage}
            onUpdate={updateStage}
            onDelete={deleteStage}
          />
        ) : activeTab === "reports" ? (
          <ReportsView
            records={records}
            products={products}
            stageLabels={stageLabels}
            filters={reportFilters}
            onFilterChange={setReportFilters}
            loading={recordsLoading}
          />
        ) : activeTab === "archive" ? (
          <ProductionArchive />
        ) : activeTab === "users" && isAdmin ? (
          <UserManagement />
        ) : (
          <Dashboard
            records={records}
            products={products}
            stageLabels={stageLabels}
            onNavigateToReports={navigateToReports}
          />
        )}
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <ChangePasswordDialog open={mustChangePassword} onSubmit={changeOwnPassword} />
      </Suspense>
    </div>
  );
};

export default Index;
