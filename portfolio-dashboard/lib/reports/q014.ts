import {
  computeAllInitiativeMetrics,
  computePortfolioTotals,
  getMetricsForInitiative,
} from "./shared";
import type { ReportFindings } from "./types";

export interface QuarterValue {
  id: string;
  name: string;
  department: string;
  q1RoiDelta: number;
  hoursSaved: number;
  patientOutcomesDelta: number;
  adoptionRate: number;
  status: string;
}

export interface Q014Data {
  initiatives: QuarterValue[];
  totalQ1ROI: number;
  totalHoursSaved: number;
  totalPatientsImpacted: number;
  averageOutcomesDelta: number;
  topContributors: QuarterValue[];
  negativeContributors: QuarterValue[];
}

export function analyzeQ014(): Q014Data {
  const allMetrics = computeAllInitiativeMetrics();

  const initiatives: QuarterValue[] = allMetrics.map((m) => {
    const timeSeries = getMetricsForInitiative(m.id);
    const latest = timeSeries[timeSeries.length - 1];
    // Sum Q1 2026 hours saved (Jan + Feb)
    const q1Months = timeSeries.filter(
      (t) => t.month >= "2026-01" && t.month <= "2026-02"
    );
    const hoursSaved = q1Months.reduce((s, t) => s + t.fte_hours_saved, 0);
    const avgOutcomes =
      q1Months.length > 0
        ? q1Months.reduce((s, t) => s + t.patient_outcomes_delta, 0) /
          q1Months.length
        : 0;

    return {
      id: m.id,
      name: m.name,
      department: m.department,
      q1RoiDelta: m.q1Delta,
      hoursSaved,
      patientOutcomesDelta: avgOutcomes,
      adoptionRate: m.adoptionRate,
      status: m.status,
    };
  });

  const sorted = [...initiatives].sort(
    (a, b) => b.q1RoiDelta - a.q1RoiDelta
  );

  const totals = computePortfolioTotals(allMetrics);
  const totalHoursSaved = initiatives.reduce((s, i) => s + i.hoursSaved, 0);
  const totalPatientsImpacted = initiatives.filter(
    (i) => i.patientOutcomesDelta > 0
  ).length;
  const averageOutcomesDelta =
    initiatives.length > 0
      ? initiatives.reduce((s, i) => s + i.patientOutcomesDelta, 0) /
        initiatives.length
      : 0;

  return {
    initiatives: sorted,
    totalQ1ROI: totals.q1ValueCreated,
    totalHoursSaved,
    totalPatientsImpacted,
    averageOutcomesDelta,
    topContributors: sorted.filter((i) => i.q1RoiDelta > 0).slice(0, 5),
    negativeContributors: sorted.filter((i) => i.q1RoiDelta < 0),
  };
}

export function getQ014Findings(): ReportFindings<Q014Data> {
  const data = analyzeQ014();

  const headline = `Q1 2026: ${data.initiatives.filter((i) => i.q1RoiDelta > 0).length} initiatives created value; ${data.totalHoursSaved.toLocaleString()} hours saved`;

  const keyFindings = [
    ...data.topContributors.slice(0, 3).map((i) => ({
      text: `${i.name}: +$${i.q1RoiDelta.toLocaleString()} ROI, ${i.hoursSaved.toLocaleString()} hours saved this quarter`,
      severity: "positive" as const,
    })),
    ...data.negativeContributors.slice(0, 2).map((i) => ({
      text: `${i.name}: $${Math.abs(i.q1RoiDelta).toLocaleString()} ROI regression this quarter`,
      severity: "critical" as const,
    })),
  ];

  return { questionId: "q-014", headline, keyFindings, data };
}
