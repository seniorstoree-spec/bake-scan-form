export interface StageRange {
  min: number;
  max: number;
}

export interface Product {
  id: string;
  name: string;
  stages: {
    dough?: StageRange;
    baking?: StageRange;
    final?: StageRange;
  };
}

export type StageName = "dough" | "baking" | "final";

export const STAGE_LABELS: { [key in StageName]: string } = {
  dough: "عجين",
  baking: "تسوية",
  final: "فينش",
};

export type ShiftType = "صباحي" | "مسائي";

export interface ReadingEntry {
  value: number | null;
  timestamp: string | null;
}

export interface Draft {
  id: string;
  productId: string;
  stage: StageName;
  date: string;
  shift: ShiftType;
  engineer: string;
  readings: ReadingEntry[];
  status: "in_progress" | "completed";
  createdAt: string;
  updatedAt: string;
}

export interface QCReadingEntry {
  value: number;
  timestamp: string;
}

export interface QCRecord {
  id: string;
  productId: string;
  stage: StageName;
  date: string;
  shift: ShiftType;
  engineer: string;
  readings: QCReadingEntry[];
  average: number;
  min: number;
  max: number;
  outOfRange: number;
  submittedAt: string;
}

export interface DraftStats {
  average: number | null;
  min: number | null;
  max: number | null;
  outOfRange: number;
  filledCount: number;
}

export interface ReportFilters {
  dateFrom: string;
  dateTo: string;
  productId: string;
  stage: StageName | "";
  shift: ShiftType | "";
}

export interface SavedReport {
  id: string;
  name: string;
  filters: ReportFilters;
  createdAt: string;
}
