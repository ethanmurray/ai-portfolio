import portfolioJson from "@/data/portfolio.json";
import type {
  InitiativeMetrics,
  PortfolioTotals,
  Q001Data,
  ReportFindings,
} from "./types";

interface RawInitiative {
  id: string;
  name: string;
  department: string;
  status: string;
  budget_allocated: number;
  budget_spent: number;
  risk_score: number;
}

interface RawMetric {
  initiative_id: string;
  month: string;
  adoption_rate: number;
  roi_cumulative: number;
  fte_hours_saved: number;
  error_rate: number;
  user_satisfaction: number;
}

interface RawRisk {
  initiative_id: string;
  severity: string;
}

const portfolio = portfolioJson as {
  initiatives: RawInitiative[];
  monthly_metrics: RawMetric[];
  risks: RawRisk[];
};

function getMetricsForInitiative(initId: string): RawMetric[] {
  return portfolio.monthly_metrics
    .filter((m) => m.initiative_id === initId)
    .sort((a, b) => a.month.localeCompare(b.month));
}

function computeInitiativeMetrics(init: RawInitiative): InitiativeMetrics {
  const metrics = getMetricsForInitiative(init.id);
  const latest = metrics[metrics.length - 1];
  const prevMonth = metrics.length >= 2 ? metrics[metrics.length - 2] : null;

  // Q1 2026 delta: difference between latest ROI and Dec 2025 ROI
  const dec2025 = metrics.find((m) => m.month === "2025-12");
  const q1Delta = dec2025
    ? latest.roi_cumulative - dec2025.roi_cumulative
    : latest.roi_cumulative;

  // Adoption trend: compare last two months
  let adoptionTrend: "up" | "down" | "flat" = "flat";
  if (prevMonth) {
    const diff = latest.adoption_rate - prevMonth.adoption_rate;
    if (diff > 0.02) adoptionTrend = "up";
    else if (diff < -0.02) adoptionTrend = "down";
  }

  // Check for critical risks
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

export function analyzeQ001(): Q001Data {
  const allMetrics = portfolio.initiatives.map(computeInitiativeMetrics);

  // Sort by efficiency descending
  const sorted = [...allMetrics].sort((a, b) => b.efficiency - a.efficiency);

  // Portfolio totals
  const totalAllocated = allMetrics.reduce(
    (s, i) => s + i.budgetAllocated,
    0
  );
  const totalSpent = allMetrics.reduce((s, i) => s + i.budgetSpent, 0);
  const totalROI = allMetrics.reduce((s, i) => s + i.roiCumulative, 0);
  const q1ValueCreated = allMetrics.reduce((s, i) => s + i.q1Delta, 0);

  const portfolioTotals: PortfolioTotals = {
    totalAllocated,
    totalSpent,
    totalROI,
    efficiency: totalSpent > 0 ? totalROI / totalSpent : 0,
    q1ValueCreated,
    initiativeCount: allMetrics.length,
  };

  // Top performers: efficiency > 3x, positive ROI, good adoption
  const topPerformers = sorted.filter(
    (i) => i.efficiency > 3 && i.roiCumulative > 0 && i.adoptionRate > 0.7
  );

  // Underperformers: negative ROI or stalled status
  const underperformers = sorted.filter(
    (i) => i.roiCumulative < 0 || i.status === "stalled"
  );

  // Watch list: declining adoption, ROI regression, or critical risk (but not already an underperformer)
  const underperformerIds = new Set(underperformers.map((i) => i.id));
  const watchList = sorted.filter(
    (i) =>
      !underperformerIds.has(i.id) &&
      (i.adoptionTrend === "down" || i.q1Delta < 0 || i.hasCriticalRisk)
  );

  return {
    portfolioTotals,
    initiatives: sorted,
    topPerformers,
    underperformers,
    watchList,
  };
}

export function getQ001Findings(): ReportFindings<Q001Data> {
  const data = analyzeQ001();

  const delivering = data.initiatives.filter(
    (i) => i.roiCumulative > 0 && i.efficiency >= 1
  ).length;
  const needsAttention = data.underperformers.length + data.watchList.length;

  const headline = `${delivering} of ${data.portfolioTotals.initiativeCount} initiatives delivering positive ROI; ${needsAttention} need attention`;

  const keyFindings = [
    ...data.topPerformers.slice(0, 3).map((i) => ({
      text: `${i.name}: ${i.efficiency.toFixed(1)}x return on investment`,
      severity: "positive" as const,
    })),
    ...data.underperformers.map((i) => ({
      text: `${i.name}: ${i.status === "stalled" ? "stalled" : "negative ROI"} — $${Math.abs(i.roiCumulative).toLocaleString()} ${i.roiCumulative < 0 ? "loss" : "ROI"} on $${i.budgetSpent.toLocaleString()} spent`,
      severity: "critical" as const,
    })),
    ...data.watchList.map((i) => ({
      text: `${i.name}: ${i.adoptionTrend === "down" ? "declining adoption" : i.hasCriticalRisk ? "critical risk flagged" : "watch momentum"}`,
      severity: "warning" as const,
    })),
  ];

  return {
    questionId: "q-001",
    headline,
    keyFindings,
    data,
  };
}
