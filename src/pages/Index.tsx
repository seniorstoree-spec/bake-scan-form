import { useState } from "react";
import { ClipboardList, BarChart3, PenLine } from "lucide-react";
import { useDrafts } from "@/hooks/useDrafts";
import { useRecords } from "@/hooks/useRecords";
import DataEntryForm from "@/components/DataEntryForm";
import Dashboard from "@/components/Dashboard";
import { cn } from "@/lib/utils";

type Tab = "entry" | "dashboard";

const Index = () => {
  const [tab, setTab] = useState<Tab>("entry");
  const { drafts, createDraft, updateReading, updateDraftMeta, deleteDraft } = useDrafts();
  const { records, submitDraft } = useRecords();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-border bg-primary px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <ClipboardList className="h-5 w-5 text-accent" />
          <h1 className="text-base font-bold tracking-tight text-primary-foreground">
            QC Data Entry
          </h1>
          {drafts.length > 0 && (
            <span className="ml-auto rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-accent-foreground">
              {drafts.length} draft{drafts.length !== 1 ? "s" : ""}
            </span>
          )}
        </div>
      </header>

      {/* Tab Bar */}
      <div className="sticky top-[53px] z-10 border-b border-border bg-card">
        <div className="mx-auto flex max-w-lg">
          <button
            onClick={() => setTab("entry")}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 py-3 text-sm font-semibold transition-colors",
              tab === "entry"
                ? "border-b-2 border-accent text-accent"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <PenLine className="h-4 w-4" />
            Data Entry
          </button>
          <button
            onClick={() => setTab("dashboard")}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 py-3 text-sm font-semibold transition-colors",
              tab === "dashboard"
                ? "border-b-2 border-accent text-accent"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <BarChart3 className="h-4 w-4" />
            Dashboard
          </button>
        </div>
      </div>

      {/* Content */}
      <main className="mx-auto max-w-lg px-4 py-5">
        {tab === "entry" ? (
          <DataEntryForm
            drafts={drafts}
            onCreateDraft={createDraft}
            onUpdateReading={updateReading}
            onUpdateMeta={updateDraftMeta}
            onDeleteDraft={deleteDraft}
            onSubmitDraft={submitDraft}
          />
        ) : (
          <Dashboard records={records} />
        )}
      </main>
    </div>
  );
};

export default Index;
