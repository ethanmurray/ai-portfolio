// Computed metrics for a single initiative
export interface InitiativeMetrics {
  id: string;
  name: string;
  department: string;
  status: string;
  budgetAllocated: number;
  budgetSpent: number;
  roiCumulative: number;
  efficiency: number; // roiCumulative / budgetSpent
  q1Delta: number; // ROI change in current quarter (Jan+Feb 2026 vs Dec 2025)
  adoptionRate: number; // latest month
  adoptionTrend: "up" | "down" | "flat";
  userSatisfaction: number; // latest month
  riskScore: number;
  hasCriticalRisk: boolean;
  errorRate: number; // latest month
  fteHoursSaved: number; // latest month
}

// Aggregate portfolio totals
export interface PortfolioTotals {
  totalAllocated: number;
  totalSpent: number;
  totalROI: number;
  efficiency: number; // totalROI / totalSpent
  q1ValueCreated: number; // sum of Q1 deltas across all initiatives
  initiativeCount: number;
}

// Q001-specific computed data
export interface Q001Data {
  portfolioTotals: PortfolioTotals;
  initiatives: InitiativeMetrics[]; // all, sorted by efficiency descending
  topPerformers: InitiativeMetrics[]; // efficiency > 3x and positive trend
  underperformers: InitiativeMetrics[]; // negative ROI or efficiency < 1x
  watchList: InitiativeMetrics[]; // declining adoption or ROI regression
}

// A single finding with severity
export interface Finding {
  text: string;
  severity: "positive" | "warning" | "critical" | "neutral";
}

// Standardized report findings — exec summaries consume this
export interface ReportFindings<TData = unknown> {
  questionId: string;
  headline: string;
  keyFindings: Finding[];
  data: TData; // the raw computed data, available for further analytics
}
