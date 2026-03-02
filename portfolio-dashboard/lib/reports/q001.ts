import {
  getPortfolio,
  computeAllInitiativeMetrics,
  computePortfolioTotals,
} from "./shared";
import type { Q001Data, ReportFindings } from "./types";

export function analyzeQ001(): Q001Data {
  const allMetrics = computeAllInitiativeMetrics();
  const sorted = [...allMetrics].sort((a, b) => b.efficiency - a.efficiency);
  const portfolioTotals = computePortfolioTotals(allMetrics);

  // Top performers: efficiency > 3x, positive ROI, good adoption
  const topPerformers = sorted.filter(
    (i) => i.efficiency > 3 && i.roiCumulative > 0 && i.adoptionRate > 0.7
  );

  // Underperformers: negative ROI or stalled status
  const underperformers = sorted.filter(
    (i) => i.roiCumulative < 0 || i.status === "stalled"
  );

  // Watch list: declining adoption, ROI regression, or critical risk (but not already underperformer)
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

  return { questionId: "q-001", headline, keyFindings, data };
}
