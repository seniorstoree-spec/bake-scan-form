import { Archive, BarChart3, ClipboardList, FileText, PenLine } from "lucide-react";

// The tabs a normal user sees, painted while the rest of the code is still loading.
const shellTabs = [
  { key: "entry", label: "إدخال", Icon: PenLine },
  { key: "reports", label: "التقارير", Icon: FileText },
  { key: "archive", label: "أرشيف الجودة", Icon: Archive },
  { key: "dashboard", label: "لوحة التحكم", Icon: BarChart3 },
];

interface StartupShellProps {
  failed?: boolean;
  onRetry?: () => void;
}

/**
 * The app's header and tab bar, rendered on their own so a phone shows the
 * screen immediately instead of a blank page while the code and the first
 * Supabase request are still on their way.
 */
export default function StartupShell({ failed = false, onRetry }: StartupShellProps) {
  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-10 border-b border-border bg-primary px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <ClipboardList className="h-5 w-5 text-accent" />
          <h1 className="text-base font-bold tracking-tight text-primary-foreground">
            نظام مراقبة الجودة
          </h1>
        </div>
      </header>

      <div className="sticky top-[53px] z-10 border-b border-border bg-card">
        <div className="mx-auto flex max-w-lg">
          {shellTabs.map(({ key, label, Icon }) => (
            <div
              key={key}
              className="flex flex-1 items-center justify-center gap-1 py-3 text-[11px] font-semibold text-muted-foreground"
            >
              <Icon className="h-4 w-4" />
              {label}
            </div>
          ))}
        </div>
      </div>

      <main className="mx-auto max-w-lg px-4 py-5">
        <div className="space-y-3 py-8 text-center">
          {failed ? (
            <>
              <p className="text-sm text-muted-foreground">تعذر الاتصال، تأكد من الإنترنت</p>
              <button onClick={onRetry} className="text-sm font-semibold text-accent">
                إعادة المحاولة
              </button>
            </>
          ) : (
            <>
              <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
              <p className="text-sm text-muted-foreground">جاري التحميل...</p>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
