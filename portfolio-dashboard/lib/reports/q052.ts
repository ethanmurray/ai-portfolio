import { getPortfolio, getMetricsForInitiative } from "./shared";
import type { ReportFindings } from "./types";

export interface PatientFriction {
  id: string;
  name: string;
  department: string;
  status: string;
  userSatisfaction: number;
  satisfactionTrend: "up" | "down" | "flat";
  errorRate: number;
  errorTrend: "up" | "down" | "flat";
  patientsImpacted: number;
  frictionScore: number; // higher = more friction
  issues: string[];
}

export interface Q052Data {
  patientFacing: PatientFriction[];
  frictionPoints: PatientFriction[];
  noFriction: PatientFriction[];
  totalPatientsAffected: number;
}

export function analyzeQ052(): Q052Data {
  const p = getPortfolio();

  const patientFacing: PatientFriction[] = p.initiatives
    .filter((init) => (init.patients_impacted_annually || 0) > 0)
    .map((init) => {
      const metrics = getMetricsForInitiative(init.id);
      const latest = metrics[metrics.length - 1];
      const prev = metrics.length >= 2 ? metrics[metrics.length - 2] : null;

      // Satisfaction trend
      let satisfactionTrend: "up" | "down" | "flat" = "flat";
      if (prev) {
        const diff = latest.user_satisfaction - prev.user_satisfaction;
        if (diff > 0.2) satisfactionTrend = "up";
        else if (diff < -0.2) satisfactionTrend = "down";
      }

      // Error trend
      let errorTrend: "up" | "down" | "flat" = "flat";
      if (prev) {
        const diff = latest.error_rate - prev.error_rate;
        if (diff > 0.01) errorTrend = "up";
        else if (diff < -0.01) errorTrend = "down";
      }

      // Friction scoring
      const issues: string[] = [];
      let frictionScore = 0;

      if (satisfactionTrend === "down") {
        frictionScore += 30;
        issues.push("Declining satisfaction");
      }
      if (latest.user_satisfaction < 3.5) {
        frictionScore += 20;
        issues.push("Low satisfaction");
      }
      if (errorTrend === "up") {
        frictionScore += 25;
        issues.push("Rising errors");
      }
      if (latest.error_rate > 0.08) {
        frictionScore += 25;
        issues.push("High error rate");
      }

      return {
        id: init.id,
        name: init.name,
        department: init.department,
        status: init.status,
        userSatisfaction: latest.user_satisfaction,
        satisfactionTrend,
        errorRate: latest.error_rate,
        errorTrend,
        patientsImpacted: init.patients_impacted_annually,
        frictionScore,
        issues,
      };
    })
    .sort((a, b) => b.frictionScore - a.frictionScore);

  const frictionPoints = patientFacing.filter((i) => i.frictionScore > 0);
  const noFriction = patientFacing.filter((i) => i.frictionScore === 0);
  const totalPatientsAffected = frictionPoints.reduce(
    (s, i) => s + i.patientsImpacted,
    0
  );

  return { patientFacing, frictionPoints, noFriction, totalPatientsAffected };
}

export function getQ052Findings(): ReportFindings<Q052Data> {
  const data = analyzeQ052();

  const headline =
    data.frictionPoints.length > 0
      ? `${data.frictionPoints.length} patient-facing tools showing friction; ${data.totalPatientsAffected.toLocaleString()} patients affected`
      : `No significant patient friction detected across ${data.patientFacing.length} patient-facing initiatives`;

  const keyFindings = [
    ...data.frictionPoints.slice(0, 3).map((i) => ({
      text: `${i.name}: ${i.issues.join(", ")} — ${i.patientsImpacted.toLocaleString()} patients affected`,
      severity:
        (i.frictionScore >= 50 ? "critical" : "warning") as
          | "critical"
          | "warning",
    })),
    ...(data.noFriction.length > 0
      ? [
          {
            text: `${data.noFriction.length} patient-facing tools operating smoothly`,
            severity: "positive" as const,
          },
        ]
      : []),
  ];

  return { questionId: "q-052", headline, keyFindings, data };
}
