import { ClipboardList } from "lucide-react";
import ProductionForm from "@/components/ProductionForm";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b border-border bg-primary px-4 py-3">
        <div className="mx-auto flex max-w-lg items-center gap-2.5">
          <ClipboardList className="h-5 w-5 text-accent" />
          <h1 className="text-base font-bold tracking-tight text-primary-foreground">
            QC Data Entry
          </h1>
        </div>
      </header>

      {/* Form */}
      <main className="mx-auto max-w-lg px-4 py-5">
        <ProductionForm />
      </main>
    </div>
  );
};

export default Index;
