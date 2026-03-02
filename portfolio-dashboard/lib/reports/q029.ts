import { getPortfolio } from "./shared";
import type { ReportFindings } from "./types";

export interface RiskConcentration {
  initiativeId: string;
  initiativeName: string;
  department: string;
  patientsImpacted: number;
  riskCount: number;
  highCriticalCount: number;
  riskTypes: string[];
  concentrationScore: number; // risk count * severity weight * patient volume
}

export interface RiskTypeConcentration {
  riskType: string;
  count: number;
  initiatives: string[];
  totalPatientsExposed: number;
}

export interface Q029Data {
  byInitiative: RiskConcentration[];
  byRiskType: RiskTypeConcentration[];
  highestConcentration: RiskConcentration[];
  totalRisks: number;
  totalPatientsExposed: number;
}

export function analyzeQ029(): Q029Data {
  const p = getPortfolio();

  // By initiative
  const initMap = new Map<string, RiskConcentration>();
  for (const init of p.initiatives) {
    const risks = p.risks.filter((r) => r.initiative_id === init.id);
    const severityWeight = (sev: string) =>
      sev === "critical" ? 4 : sev === "high" ? 3 : sev === "medium" ? 2 : 1;

    const totalWeight = risks.reduce(
      (s, r) => s + severityWeight(r.severity),
      0
    );
    const patients = init.patients_impacted_annually || 0;

    initMap.set(init.id, {
      initiativeId: init.id,
      initiativeName: init.name,
      department: init.department,
      patientsImpacted: patients,
      riskCount: risks.length,
      highCriticalCount: risks.filter(
        (r) => r.severity === "high" || r.severity === "critical"
      ).length,
      riskTypes: [...new Set(risks.map((r) => r.risk_type))],
      concentrationScore:
        patients > 0 ? totalWeight * Math.log10(patients) : totalWeight,
    });
  }

  const byInitiative = [...initMap.values()]
    .filter((i) => i.riskCount > 0)
    .sort((a, b) => b.concentrationScore - a.concentrationScore);

  // By risk type
  const typeMap = new Map<string, RiskTypeConcentration>();
  for (const risk of p.risks) {
    if (!typeMap.has(risk.risk_type)) {
      typeMap.set(risk.risk_type, {
        riskType: risk.risk_type,
        count: 0,
        initiatives: [],
        totalPatientsExposed: 0,
      });
    }
    const group = typeMap.get(risk.risk_type)!;
    group.count++;
    const init = p.initiatives.find((i) => i.id === risk.initiative_id);
    if (init && !group.initiatives.includes(init.name)) {
      group.initiatives.push(init.name);
      group.totalPatientsExposed += init.patients_impacted_annually || 0;
    }
  }
  const byRiskType = [...typeMap.values()].sort((a, b) => b.count - a.count);

  const totalPatientsExposed = byInitiative
    .filter((i) => i.highCriticalCount > 0)
    .reduce((s, i) => s + i.patientsImpacted, 0);

  return {
    byInitiative,
    byRiskType,
    highestConcentration: byInitiative.slice(0, 5),
    totalRisks: p.risks.length,
    totalPatientsExposed,
  };
}

export function getQ029Findings(): ReportFindings<Q029Data> {
  const data = analyzeQ029();

  const headline = `${data.totalRisks} risks across ${data.byInitiative.length} initiatives; ${data.totalPatientsExposed.toLocaleString()} patients in high/critical risk zones`;

  const keyFindings = [
    ...data.highestConcentration.slice(0, 3).map((i) => ({
      text: `${i.initiativeName}: ${i.riskCount} risks (${i.highCriticalCount} high/critical) affecting ${i.patientsImpacted.toLocaleString()} patients`,
      severity:
        (i.highCriticalCount > 0 ? "warning" : "neutral") as
          | "warning"
          | "neutral",
    })),
    ...data.byRiskType.slice(0, 1).map((t) => ({
      text: `Most common risk type: "${t.riskType}" across ${t.count} instances in ${t.initiatives.length} initiatives`,
      severity: "neutral" as const,
    })),
  ];

  return { questionId: "q-029", headline, keyFindings, data };
}
