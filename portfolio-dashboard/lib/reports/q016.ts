import { getPortfolio, getMetricsForInitiative } from "./shared";
import type { ReportFindings } from "./types";

export interface MonthlySpendVsBenefit {
  month: string;
  cumulativeSpend: number;
  cumulativeROI: number;
  netValue: number;
}

export interface Q016Data {
  timeSeries: MonthlySpendVsBenefit[];
  latestSpend: number;
  latestROI: number;
  spendGrowingFaster: boolean;
  netValueTrend: "improving" | "declining" | "flat";
  spendGrowthRate: number;
  roiGrowthRate: number;
}

export function analyzeQ016(): Q016Data {
  const p = getPortfolio();

  // Collect all unique months
  const monthSet = new Set<string>();
  p.monthly_metrics.forEach((m) => monthSet.add(m.month));
  const months = [...monthSet].sort();

  // For spend: approximate monthly spending as budget_spent / months since start
  // For ROI: sum of roi_cumulative across all initiatives each month
  const timeSeries: MonthlySpendVsBenefit[] = months.map((month) => {
    let cumulativeROI = 0;
    let cumulativeSpend = 0;

    for (const init of p.initiatives) {
      const metrics = getMetricsForInitiative(init.id);
      const monthMetric = metrics.find((m) => m.month === month);
      if (monthMetric) {
        cumulativeROI += monthMetric.roi_cumulative;
      }

      // Approximate cumulative spend up to this month
      const startDate = new Date(init.start_date);
      const monthDate = new Date(month + "-15");
      if (monthDate >= startDate) {
        const totalMonths = Math.max(
          1,
          Math.round(
            (new Date("2026-02-27").getTime() - startDate.getTime()) /
              (30.44 * 24 * 60 * 60 * 1000)
          )
        );
        const monthsSinceStart = Math.max(
          1,
          Math.round(
            (monthDate.getTime() - startDate.getTime()) /
              (30.44 * 24 * 60 * 60 * 1000)
          )
        );
        cumulativeSpend +=
          (init.budget_spent * monthsSinceStart) / totalMonths;
      }
    }

    return {
      month,
      cumulativeSpend,
      cumulativeROI,
      netValue: cumulativeROI - cumulativeSpend,
    };
  });

  const latest = timeSeries[timeSeries.length - 1];
  const prev =
    timeSeries.length >= 2 ? timeSeries[timeSeries.length - 2] : null;

  // Growth rates (month over month)
  const spendGrowthRate =
    prev && prev.cumulativeSpend > 0
      ? (latest.cumulativeSpend - prev.cumulativeSpend) / prev.cumulativeSpend
      : 0;
  const roiGrowthRate =
    prev && prev.cumulativeROI > 0
      ? (latest.cumulativeROI - prev.cumulativeROI) / prev.cumulativeROI
      : 0;

  const spendGrowingFaster = spendGrowthRate > roiGrowthRate && roiGrowthRate >= 0;

  // Net value trend over last 3 months
  let netValueTrend: "improving" | "declining" | "flat" = "flat";
  if (timeSeries.length >= 3) {
    const recent = timeSeries.slice(-3);
    const netDelta = recent[2].netValue - recent[0].netValue;
    if (netDelta > 100000) netValueTrend = "improving";
    else if (netDelta < -100000) netValueTrend = "declining";
  }

  return {
    timeSeries,
    latestSpend: latest.cumulativeSpend,
    latestROI: latest.cumulativeROI,
    spendGrowingFaster,
    netValueTrend,
    spendGrowthRate,
    roiGrowthRate,
  };
}

export function getQ016Findings(): ReportFindings<Q016Data> {
  const data = analyzeQ016();

  const headline = data.spendGrowingFaster
    ? `AI spend is growing faster than AI benefits — net value trend: ${data.netValueTrend}`
    : `AI benefits outpacing spend — net value trend: ${data.netValueTrend}`;

  const keyFindings = [
    {
      text: `Cumulative spend: $${(data.latestSpend / 1_000_000).toFixed(1)}M vs cumulative ROI: $${(data.latestROI / 1_000_000).toFixed(1)}M`,
      severity: (data.latestROI > data.latestSpend ? "positive" : "warning") as
        | "positive"
        | "warning",
    },
    data.spendGrowingFaster
      ? {
          text: `Spend growth (${(data.spendGrowthRate * 100).toFixed(1)}%/mo) exceeds ROI growth (${(data.roiGrowthRate * 100).toFixed(1)}%/mo)`,
          severity: "warning" as const,
        }
      : {
          text: `ROI growth (${(data.roiGrowthRate * 100).toFixed(1)}%/mo) keeping pace with spend growth (${(data.spendGrowthRate * 100).toFixed(1)}%/mo)`,
          severity: "positive" as const,
        },
  ];

  return { questionId: "q-016", headline, keyFindings, data };
}
