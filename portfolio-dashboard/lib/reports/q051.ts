import { getPortfolio, getMetricsForInitiative } from "./shared";
import type { ReportFindings } from "./types";

export interface PatientImprovement {
  id: string;
  name: string;
  department: string;
  status: string;
  patientOutcomesDelta: number;
  patientOutcomesTrend: number[]; // last 3 months
  userSatisfaction: number;
  patientsImpacted: number;
  adoptionRate: number;
}

export interface Q051Data {
  patientFacing: PatientImprovement[];
  improving: PatientImprovement[];
  declining: PatientImprovement[];
  totalPatientsImpacted: number;
  averageOutcomesDelta: number;
  biggestWins: PatientImprovement[];
}

export function analyzeQ051(): Q051Data {
  const p = getPortfolio();

  const patientFacing: PatientImprovement[] = p.initiatives
    .filter((init) => (init.patients_impacted_annually || 0) > 0)
    .map((init) => {
      const metrics = getMetricsForInitiative(init.id);
      const latest = metrics[metrics.length - 1];
      const last3 = metrics.slice(-3).map((m) => m.patient_outcomes_delta);

      return {
        id: init.id,
        name: init.name,
        department: init.department,
        status: init.status,
        patientOutcomesDelta: latest.patient_outcomes_delta,
        patientOutcomesTrend: last3,
        userSatisfaction: latest.user_satisfaction,
        patientsImpacted: init.patients_impacted_annually,
        adoptionRate: latest.adoption_rate,
      };
    })
    .sort((a, b) => b.patientOutcomesDelta - a.patientOutcomesDelta);

  const improving = patientFacing.filter((i) => i.patientOutcomesDelta > 0);
  const declining = patientFacing.filter((i) => i.patientOutcomesDelta < 0);
  const totalPatientsImpacted = improving.reduce(
    (s, i) => s + i.patientsImpacted,
    0
  );
  const averageOutcomesDelta =
    patientFacing.length > 0
      ? patientFacing.reduce((s, i) => s + i.patientOutcomesDelta, 0) /
        patientFacing.length
      : 0;

  return {
    patientFacing,
    improving,
    declining,
    totalPatientsImpacted,
    averageOutcomesDelta,
    biggestWins: improving.slice(0, 5),
  };
}

export function getQ051Findings(): ReportFindings<Q051Data> {
  const data = analyzeQ051();

  const headline = `${data.improving.length} of ${data.patientFacing.length} patient-facing initiatives showing positive outcomes; ${data.totalPatientsImpacted.toLocaleString()} patients impacted`;

  const keyFindings = [
    ...data.biggestWins.slice(0, 3).map((i) => ({
      text: `${i.name}: +${(i.patientOutcomesDelta * 100).toFixed(1)}% outcomes improvement, ${i.patientsImpacted.toLocaleString()} patients/year`,
      severity: "positive" as const,
    })),
    ...data.declining.slice(0, 2).map((i) => ({
      text: `${i.name}: ${(i.patientOutcomesDelta * 100).toFixed(1)}% outcomes decline — needs investigation`,
      severity: "critical" as const,
    })),
  ];

  return { questionId: "q-051", headline, keyFindings, data };
}
