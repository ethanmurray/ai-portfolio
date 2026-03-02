import { computeAllInitiativeMetrics, getMetricsForInitiative } from "./shared";
import type { ReportFindings } from "./types";

export interface EvidenceScore {
  id: string;
  name: string;
  department: string;
  status: string;
  roiCumulative: number;
  confidenceScore: number; // 0-100
  confidenceTier: "strong" | "moderate" | "weak";
  monthsOfData: number;
  hasAdoptionTrend: boolean;
  hasStableErrorRate: boolean;
  adoptionRate: number;
  dataPoints: number;
}

export interface Q015Data {
  initiatives: EvidenceScore[];
  strongEvidence: EvidenceScore[];
  moderateEvidence: EvidenceScore[];
  weakEvidence: EvidenceScore[];
  averageConfidence: number;
}

export function analyzeQ015(): Q015Data {
  const allMetrics = computeAllInitiativeMetrics();

  const initiatives: EvidenceScore[] = allMetrics.map((m) => {
    const timeSeries = getMetricsForInitiative(m.id);
    const monthsOfData = timeSeries.length;

    // Score adoption trend consistency (0-25)
    let adoptionScore = 0;
    if (monthsOfData >= 6) adoptionScore += 10;
    if (monthsOfData >= 9) adoptionScore += 5;
    if (m.adoptionRate > 0.5) adoptionScore += 5;
    if (m.adoptionTrend === "up") adoptionScore += 5;

    // Score error rate stability (0-25)
    let errorScore = 0;
    if (monthsOfData >= 3) {
      const recent = timeSeries.slice(-3);
      const errorVariance =
        Math.max(...recent.map((r) => r.error_rate)) -
        Math.min(...recent.map((r) => r.error_rate));
      if (errorVariance < 0.02) errorScore += 15;
      else if (errorVariance < 0.05) errorScore += 10;
      if (m.errorRate < 0.05) errorScore += 10;
      else if (m.errorRate < 0.1) errorScore += 5;
    }

    // Score data completeness (0-25)
    let dataScore = 0;
    if (monthsOfData >= 3) dataScore += 5;
    if (monthsOfData >= 6) dataScore += 5;
    if (monthsOfData >= 9) dataScore += 5;
    if (monthsOfData >= 12) dataScore += 10;

    // Score ROI trajectory consistency (0-25)
    let roiScore = 0;
    if (m.roiCumulative > 0) roiScore += 10;
    if (m.q1Delta > 0) roiScore += 5;
    if (m.efficiency > 1) roiScore += 5;
    if (m.efficiency > 2) roiScore += 5;

    const confidenceScore = adoptionScore + errorScore + dataScore + roiScore;
    const hasAdoptionTrend = monthsOfData >= 3;
    const hasStableErrorRate =
      monthsOfData >= 3 &&
      (() => {
        const recent = timeSeries.slice(-3);
        const variance =
          Math.max(...recent.map((r) => r.error_rate)) -
          Math.min(...recent.map((r) => r.error_rate));
        return variance < 0.02;
      })();

    const confidenceTier: "strong" | "moderate" | "weak" =
      confidenceScore >= 65 ? "strong" : confidenceScore >= 40 ? "moderate" : "weak";

    return {
      id: m.id,
      name: m.name,
      department: m.department,
      status: m.status,
      roiCumulative: m.roiCumulative,
      confidenceScore,
      confidenceTier,
      monthsOfData,
      hasAdoptionTrend,
      hasStableErrorRate,
      adoptionRate: m.adoptionRate,
      dataPoints: monthsOfData,
    };
  });

  const sorted = [...initiatives].sort(
    (a, b) => b.confidenceScore - a.confidenceScore
  );

  return {
    initiatives: sorted,
    strongEvidence: sorted.filter((i) => i.confidenceTier === "strong"),
    moderateEvidence: sorted.filter((i) => i.confidenceTier === "moderate"),
    weakEvidence: sorted.filter((i) => i.confidenceTier === "weak"),
    averageConfidence:
      sorted.reduce((s, i) => s + i.confidenceScore, 0) / sorted.length,
  };
}

export function getQ015Findings(): ReportFindings<Q015Data> {
  const data = analyzeQ015();

  const headline = `ROI evidence: ${data.strongEvidence.length} strong, ${data.moderateEvidence.length} moderate, ${data.weakEvidence.length} weak across ${data.initiatives.length} initiatives`;

  const keyFindings = [
    ...data.strongEvidence.slice(0, 2).map((i) => ({
      text: `${i.name}: confidence score ${i.confidenceScore}/100 — ${i.monthsOfData} months of consistent data`,
      severity: "positive" as const,
    })),
    ...data.weakEvidence.slice(0, 2).map((i) => ({
      text: `${i.name}: confidence score ${i.confidenceScore}/100 — insufficient data to defend ROI claims`,
      severity: "warning" as const,
    })),
  ];

  return { questionId: "q-015", headline, keyFindings, data };
}
