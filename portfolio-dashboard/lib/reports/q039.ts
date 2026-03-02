import { computeAllInitiativeMetrics, getMetricsForInitiative } from "./shared";
import type { ReportFindings } from "./types";

export interface AdoptionEntry {
  id: string;
  name: string;
  department: string;
  status: string;
  adoptionRate: number;
  adoptionTrend: "up" | "down" | "flat";
  threeMonthTrend: number[]; // last 3 months adoption rates
  userSatisfaction: number;
  fteHoursSaved: number;
}

export interface Q039Data {
  initiatives: AdoptionEntry[];
  declining: AdoptionEntry[];
  flat: AdoptionEntry[];
  growing: AdoptionEntry[];
  averageAdoption: number;
  highAdoption: AdoptionEntry[];
  lowAdoption: AdoptionEntry[];
}

export function analyzeQ039(): Q039Data {
  const allMetrics = computeAllInitiativeMetrics();

  const initiatives: AdoptionEntry[] = allMetrics
    .filter((m) => m.status !== "stalled")
    .map((m) => {
      const timeSeries = getMetricsForInitiative(m.id);
      const last3 = timeSeries.slice(-3).map((t) => t.adoption_rate);

      return {
        id: m.id,
        name: m.name,
        department: m.department,
        status: m.status,
        adoptionRate: m.adoptionRate,
        adoptionTrend: m.adoptionTrend,
        threeMonthTrend: last3,
        userSatisfaction: m.userSatisfaction,
        fteHoursSaved: m.fteHoursSaved,
      };
    })
    .sort((a, b) => b.adoptionRate - a.adoptionRate);

  const declining = initiatives.filter((i) => i.adoptionTrend === "down");
  const flat = initiatives.filter((i) => i.adoptionTrend === "flat");
  const growing = initiatives.filter((i) => i.adoptionTrend === "up");
  const averageAdoption =
    initiatives.length > 0
      ? initiatives.reduce((s, i) => s + i.adoptionRate, 0) /
        initiatives.length
      : 0;
  const highAdoption = initiatives.filter((i) => i.adoptionRate >= 0.7);
  const lowAdoption = initiatives.filter((i) => i.adoptionRate < 0.3);

  return {
    initiatives,
    declining,
    flat,
    growing,
    averageAdoption,
    highAdoption,
    lowAdoption,
  };
}

export function getQ039Findings(): ReportFindings<Q039Data> {
  const data = analyzeQ039();

  const headline = `Adoption: ${data.growing.length} growing, ${data.flat.length} flat, ${data.declining.length} declining; average ${(data.averageAdoption * 100).toFixed(0)}%`;

  const keyFindings = [
    ...data.highAdoption.slice(0, 2).map((i) => ({
      text: `${i.name}: ${(i.adoptionRate * 100).toFixed(0)}% adoption, trend ${i.adoptionTrend}`,
      severity: "positive" as const,
    })),
    ...data.declining.map((i) => ({
      text: `${i.name}: declining adoption at ${(i.adoptionRate * 100).toFixed(0)}% — investigate barriers`,
      severity: "warning" as const,
    })),
    ...data.lowAdoption
      .filter((i) => i.adoptionTrend !== "up")
      .slice(0, 2)
      .map((i) => ({
        text: `${i.name}: only ${(i.adoptionRate * 100).toFixed(0)}% adoption — may need intervention`,
        severity: "warning" as const,
      })),
  ];

  return { questionId: "q-039", headline, keyFindings, data };
}
