import portfolioJson from "@/data/portfolio.json";
import type { InitiativeMetrics, PortfolioTotals } from "./types";

// ── Raw JSON shapes ──────────────────────────────────────────────

export interface RawInitiative {
  id: string;
  name: string;
  department: string;
  departments: string[];
  status: string;
  start_date: string;
  projected_end_date: string;
  budget_allocated: number;
  budget_spent: number;
  owner: string;
  strategic_priority: string;
  risk_score: number;
  description: string;
  category: string;
  subcategory: string;
  vendor: string;
  technology_type: string[];
  patients_impacted_annually: number;
  time_savings_hours_per_year: number;
}

export interface RawMetric {
  initiative_id: string;
  month: string;
  adoption_rate: number;
  roi_cumulative: number;
  fte_hours_saved: number;
  error_rate: number;
  patient_outcomes_delta: number;
  user_satisfaction: number;
}

export interface RawRisk {
  initiative_id: string;
  risk_type: string;
  severity: string;
  description: string;
  mitigation_status: string;
  last_reviewed: string;
}

export interface RawProjection {
  initiative_id: string;
  projected_roi: number;
  projected_adoption: number;
  confidence: string;
  key_assumptions: string;
}

export interface RawResource {
  initiative_id: string;
  data_scientists: number;
  engineers: number;
  clinical_liaisons: number;
  blocked_by: string | null;
}

export interface Portfolio {
  as_of: string;
  organization: string;
  initiatives: RawInitiative[];
  monthly_metrics: RawMetric[];
  risks: RawRisk[];
  projections: {
    "6_month": RawProjection[];
    "12_month": RawProjection[];
    "3_year": RawProjection[];
  };
  resource_allocation: RawResource[];
}

// ── Data Access ──────────────────────────────────────────────────

export function getPortfolio(): Portfolio {
  return portfolioJson as unknown as Portfolio;
}

export function getMetricsForInitiative(initId: string): RawMetric[] {
  const p = getPortfolio();
  return p.monthly_metrics
    .filter((m) => m.initiative_id === initId)
    .sort((a, b) => a.month.localeCompare(b.month));
}

export function getRisksForInitiative(initId: string): RawRisk[] {
  const p = getPortfolio();
  return p.risks.filter((r) => r.initiative_id === initId);
}

// ── Computation ──────────────────────────────────────────────────

export function computeInitiativeMetrics(
  init: RawInitiative
): InitiativeMetrics {
  const portfolio = getPortfolio();
  const metrics = getMetricsForInitiative(init.id);
  const latest = metrics[metrics.length - 1];
  const prevMonth = metrics.length >= 2 ? metrics[metrics.length - 2] : null;

  // Q1 2026 delta
  const dec2025 = metrics.find((m) => m.month === "2025-12");
  const q1Delta = dec2025
    ? latest.roi_cumulative - dec2025.roi_cumulative
    : latest.roi_cumulative;

  // Adoption trend
  let adoptionTrend: "up" | "down" | "flat" = "flat";
  if (prevMonth) {
    const diff = latest.adoption_rate - prevMonth.adoption_rate;
    if (diff > 0.02) adoptionTrend = "up";
    else if (diff < -0.02) adoptionTrend = "down";
  }

  // Critical risks
  const hasCriticalRisk = portfolio.risks.some(
    (r) => r.initiative_id === init.id && r.severity === "critical"
  );

  const efficiency =
    init.budget_spent > 0 ? latest.roi_cumulative / init.budget_spent : 0;

  return {
    id: init.id,
    name: init.name,
    department: init.department,
    status: init.status,
    budgetAllocated: init.budget_allocated,
    budgetSpent: init.budget_spent,
    roiCumulative: latest.roi_cumulative,
    efficiency,
    q1Delta,
    adoptionRate: latest.adoption_rate,
    adoptionTrend,
    userSatisfaction: latest.user_satisfaction,
    riskScore: init.risk_score,
    hasCriticalRisk,
    errorRate: latest.error_rate,
    fteHoursSaved: latest.fte_hours_saved,
  };
}

export function computeAllInitiativeMetrics(): InitiativeMetrics[] {
  const p = getPortfolio();
  return p.initiatives.map(computeInitiativeMetrics);
}

export function computePortfolioTotals(
  metrics: InitiativeMetrics[]
): PortfolioTotals {
  const totalAllocated = metrics.reduce((s, i) => s + i.budgetAllocated, 0);
  const totalSpent = metrics.reduce((s, i) => s + i.budgetSpent, 0);
  const totalROI = metrics.reduce((s, i) => s + i.roiCumulative, 0);
  const q1ValueCreated = metrics.reduce((s, i) => s + i.q1Delta, 0);

  return {
    totalAllocated,
    totalSpent,
    totalROI,
    efficiency: totalSpent > 0 ? totalROI / totalSpent : 0,
    q1ValueCreated,
    initiativeCount: metrics.length,
  };
}
