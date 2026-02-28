import portfolioJson from "@/data/portfolio.json";

interface RawInitiative {
  id: string;
  name: string;
  department: string;
  status: string;
  start_date: string;
  projected_end_date: string;
  budget_allocated: number;
  budget_spent: number;
  owner: string;
  strategic_priority: string;
  risk_score: number;
  description: string;
}

interface RawMetric {
  initiative_id: string;
  month: string;
  adoption_rate: number;
  roi_cumulative: number;
  fte_hours_saved: number;
  error_rate: number;
  patient_outcomes_delta: number;
  user_satisfaction: number;
}

interface RawRisk {
  initiative_id: string;
  risk_type: string;
  severity: string;
  description: string;
  mitigation_status: string;
  last_reviewed: string;
}

interface RawProjection {
  initiative_id: string;
  projected_roi: number;
  projected_adoption: number;
  confidence: string;
  key_assumptions: string;
}

interface RawResource {
  initiative_id: string;
  data_scientists: number;
  engineers: number;
  clinical_liaisons: number;
  blocked_by: string | null;
}

const portfolio = portfolioJson as {
  initiatives: RawInitiative[];
  monthly_metrics: RawMetric[];
  risks: RawRisk[];
  projections: {
    "6_month": RawProjection[];
    "12_month": RawProjection[];
    "3_year": RawProjection[];
  };
  resource_allocation: RawResource[];
};

// Exported types

export interface MonthlyMetric {
  month: string;
  adoptionRate: number;
  roiCumulative: number;
  fteHoursSaved: number;
  errorRate: number;
  patientOutcomesDelta: number;
  userSatisfaction: number;
}

export interface InitiativeRisk {
  riskType: string;
  severity: string;
  description: string;
  mitigationStatus: string;
  lastReviewed: string;
}

export interface InitiativeProjection {
  horizon: string;
  horizonLabel: string;
  projectedRoi: number;
  projectedAdoption: number;
  confidence: string;
  keyAssumptions: string;
}

export interface InitiativeResources {
  dataScientists: number;
  engineers: number;
  clinicalLiaisons: number;
  blockedBy: string | null;
  blockedByName: string | null;
}

export interface InitiativeDetail {
  id: string;
  name: string;
  department: string;
  status: string;
  startDate: string;
  projectedEndDate: string;
  budgetAllocated: number;
  budgetSpent: number;
  budgetPercent: number;
  owner: string;
  strategicPriority: string;
  riskScore: number;
  description: string;

  // Latest month metrics
  latestMetrics: MonthlyMetric;

  // Full time series
  monthlyMetrics: MonthlyMetric[];

  // Risks, projections, resources
  risks: InitiativeRisk[];
  projections: InitiativeProjection[];
  resources: InitiativeResources;
}

const horizonLabels: Record<string, string> = {
  "6_month": "6 Months",
  "12_month": "12 Months",
  "3_year": "3 Years",
};

export function getInitiativeDetail(
  initId: string
): InitiativeDetail | undefined {
  const init = portfolio.initiatives.find((i) => i.id === initId);
  if (!init) return undefined;

  // Monthly metrics
  const rawMetrics = portfolio.monthly_metrics
    .filter((m) => m.initiative_id === initId)
    .sort((a, b) => a.month.localeCompare(b.month));

  const monthlyMetrics: MonthlyMetric[] = rawMetrics.map((m) => ({
    month: m.month,
    adoptionRate: m.adoption_rate,
    roiCumulative: m.roi_cumulative,
    fteHoursSaved: m.fte_hours_saved,
    errorRate: m.error_rate,
    patientOutcomesDelta: m.patient_outcomes_delta,
    userSatisfaction: m.user_satisfaction,
  }));

  const latestMetrics = monthlyMetrics[monthlyMetrics.length - 1];

  // Risks
  const risks: InitiativeRisk[] = portfolio.risks
    .filter((r) => r.initiative_id === initId)
    .map((r) => ({
      riskType: r.risk_type,
      severity: r.severity,
      description: r.description,
      mitigationStatus: r.mitigation_status,
      lastReviewed: r.last_reviewed,
    }));

  // Projections
  const projections: InitiativeProjection[] = [];
  for (const horizon of ["6_month", "12_month", "3_year"] as const) {
    const proj = portfolio.projections[horizon]?.find(
      (p) => p.initiative_id === initId
    );
    if (proj) {
      projections.push({
        horizon,
        horizonLabel: horizonLabels[horizon] || horizon,
        projectedRoi: proj.projected_roi,
        projectedAdoption: proj.projected_adoption,
        confidence: proj.confidence,
        keyAssumptions: proj.key_assumptions,
      });
    }
  }

  // Resources
  const rawRes = portfolio.resource_allocation.find(
    (r) => r.initiative_id === initId
  );
  const blockedByInit = rawRes?.blocked_by
    ? portfolio.initiatives.find((i) => i.id === rawRes.blocked_by)
    : null;

  const resources: InitiativeResources = {
    dataScientists: rawRes?.data_scientists ?? 0,
    engineers: rawRes?.engineers ?? 0,
    clinicalLiaisons: rawRes?.clinical_liaisons ?? 0,
    blockedBy: rawRes?.blocked_by ?? null,
    blockedByName: blockedByInit?.name ?? null,
  };

  return {
    id: init.id,
    name: init.name,
    department: init.department,
    status: init.status,
    startDate: init.start_date,
    projectedEndDate: init.projected_end_date,
    budgetAllocated: init.budget_allocated,
    budgetSpent: init.budget_spent,
    budgetPercent:
      init.budget_allocated > 0
        ? init.budget_spent / init.budget_allocated
        : 0,
    owner: init.owner,
    strategicPriority: init.strategic_priority,
    riskScore: init.risk_score,
    description: init.description,
    latestMetrics,
    monthlyMetrics,
    risks,
    projections,
    resources,
  };
}
