import { getPortfolio } from "./shared";
import type { ReportFindings } from "./types";

export interface SecurityRisk {
  initiativeId: string;
  initiativeName: string;
  department: string;
  riskType: string;
  severity: string;
  description: string;
  mitigationStatus: string;
  lastReviewed: string;
}

export interface Q061Data {
  securityRisks: SecurityRisk[];
  bySeverity: { severity: string; count: number }[];
  byType: { riskType: string; count: number }[];
  initiativesWithSecurityRisk: number;
  totalSecurityRisks: number;
  gapsExist: boolean;
  unmitigatedCount: number;
}

export function analyzeQ061(): Q061Data {
  const p = getPortfolio();

  // Filter for technical, data_quality, integration, and security-related risks
  const securityTypes = ["technical", "data_quality", "integration", "security", "privacy"];
  const securityRisks: SecurityRisk[] = p.risks
    .filter((r) => securityTypes.includes(r.risk_type))
    .map((r) => {
      const init = p.initiatives.find((i) => i.id === r.initiative_id);
      return {
        initiativeId: r.initiative_id,
        initiativeName: init?.name ?? r.initiative_id,
        department: init?.department ?? "Unknown",
        riskType: r.risk_type,
        severity: r.severity,
        description: r.description,
        mitigationStatus: r.mitigation_status,
        lastReviewed: r.last_reviewed,
      };
    })
    .sort((a, b) => {
      const sevOrder: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
      return (sevOrder[a.severity] ?? 4) - (sevOrder[b.severity] ?? 4);
    });

  // By severity
  const sevMap = new Map<string, number>();
  for (const r of securityRisks) {
    sevMap.set(r.severity, (sevMap.get(r.severity) ?? 0) + 1);
  }
  const bySeverity = [...sevMap.entries()].map(([severity, count]) => ({
    severity,
    count,
  }));

  // By type
  const typeMap = new Map<string, number>();
  for (const r of securityRisks) {
    typeMap.set(r.riskType, (typeMap.get(r.riskType) ?? 0) + 1);
  }
  const byType = [...typeMap.entries()]
    .map(([riskType, count]) => ({ riskType, count }))
    .sort((a, b) => b.count - a.count);

  const uniqueInits = new Set(securityRisks.map((r) => r.initiativeId));
  const unmitigatedCount = securityRisks.filter(
    (r) =>
      r.mitigationStatus !== "resolved" && r.mitigationStatus !== "accepted"
  ).length;

  return {
    securityRisks,
    bySeverity,
    byType,
    initiativesWithSecurityRisk: uniqueInits.size,
    totalSecurityRisks: securityRisks.length,
    gapsExist: securityRisks.some(
      (r) =>
        (r.severity === "high" || r.severity === "critical") &&
        r.mitigationStatus !== "resolved"
    ),
    unmitigatedCount,
  };
}

export function getQ061Findings(): ReportFindings<Q061Data> {
  const data = analyzeQ061();

  const headline = `${data.totalSecurityRisks} technical/data risks across ${data.initiativesWithSecurityRisk} initiatives; ${data.unmitigatedCount} actively being mitigated`;

  const keyFindings = [
    ...data.securityRisks
      .filter((r) => r.severity === "critical" || r.severity === "high")
      .slice(0, 3)
      .map((r) => ({
        text: `${r.initiativeName}: ${r.severity} ${r.riskType} risk — ${r.description}`,
        severity:
          (r.severity === "critical" ? "critical" : "warning") as
            | "critical"
            | "warning",
      })),
    data.gapsExist
      ? {
          text: "Security gaps exist — high/critical technical risks without full mitigation",
          severity: "critical" as const,
        }
      : {
          text: "No unmitigated high/critical security risks identified",
          severity: "positive" as const,
        },
  ];

  return { questionId: "q-061", headline, keyFindings, data };
}
