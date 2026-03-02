import { computeAllInitiativeMetrics } from "./shared";
import type { ReportFindings } from "./types";

export interface WorkflowIssue {
  id: string;
  name: string;
  department: string;
  status: string;
  errorRate: number;
  userSatisfaction: number;
  adoptionRate: number;
  issueScore: number; // higher = worse (high error + low satisfaction)
  primaryIssue: string;
}

export interface Q040Data {
  initiatives: WorkflowIssue[];
  brokenWorkflows: WorkflowIssue[];
  atRisk: WorkflowIssue[];
  healthy: WorkflowIssue[];
}

export function analyzeQ040(): Q040Data {
  const allMetrics = computeAllInitiativeMetrics();

  const initiatives: WorkflowIssue[] = allMetrics.map((m) => {
    // Issue score: normalize error rate (0-1 → 0-50) + invert satisfaction (5→0, 1→50)
    const errorScore = m.errorRate * 500; // 0.1 → 50
    const satScore = (5 - m.userSatisfaction) * 12.5; // 1.0 → 50
    const issueScore = errorScore + satScore;

    let primaryIssue = "No major issues";
    if (m.errorRate > 0.08 && m.userSatisfaction < 3.5) {
      primaryIssue = "High error rate with low satisfaction";
    } else if (m.errorRate > 0.08) {
      primaryIssue = "High error rate";
    } else if (m.userSatisfaction < 3.5) {
      primaryIssue = "Low user satisfaction";
    } else if (m.errorRate > 0.05) {
      primaryIssue = "Elevated error rate";
    }

    return {
      id: m.id,
      name: m.name,
      department: m.department,
      status: m.status,
      errorRate: m.errorRate,
      userSatisfaction: m.userSatisfaction,
      adoptionRate: m.adoptionRate,
      issueScore,
      primaryIssue,
    };
  });

  const sorted = [...initiatives].sort((a, b) => b.issueScore - a.issueScore);

  const brokenWorkflows = sorted.filter(
    (i) => i.errorRate > 0.08 && i.userSatisfaction < 3.5
  );
  const atRisk = sorted.filter(
    (i) =>
      !brokenWorkflows.includes(i) &&
      (i.errorRate > 0.05 || i.userSatisfaction < 3.5)
  );
  const healthy = sorted.filter(
    (i) => !brokenWorkflows.includes(i) && !atRisk.includes(i)
  );

  return { initiatives: sorted, brokenWorkflows, atRisk, healthy };
}

export function getQ040Findings(): ReportFindings<Q040Data> {
  const data = analyzeQ040();

  const headline = `${data.brokenWorkflows.length} broken workflows, ${data.atRisk.length} at risk, ${data.healthy.length} healthy`;

  const keyFindings = [
    ...data.brokenWorkflows.map((i) => ({
      text: `${i.name}: ${(i.errorRate * 100).toFixed(1)}% error rate, ${i.userSatisfaction.toFixed(1)}/5 satisfaction — workflow is broken`,
      severity: "critical" as const,
    })),
    ...data.atRisk.slice(0, 3).map((i) => ({
      text: `${i.name}: ${i.primaryIssue} (error: ${(i.errorRate * 100).toFixed(1)}%, satisfaction: ${i.userSatisfaction.toFixed(1)}/5)`,
      severity: "warning" as const,
    })),
  ];

  return { questionId: "q-040", headline, keyFindings, data };
}
