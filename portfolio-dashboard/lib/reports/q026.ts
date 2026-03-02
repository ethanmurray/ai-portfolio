import { getPortfolio } from "./shared";
import type { ReportFindings } from "./types";

export interface RedFlagRisk {
  initiativeId: string;
  initiativeName: string;
  department: string;
  riskType: string;
  severity: string;
  description: string;
  mitigationStatus: string;
  lastReviewed: string;
}

export interface Q026Data {
  redFlags: RedFlagRisk[];
  byInitiative: { id: string; name: string; count: number; risks: RedFlagRisk[] }[];
  bySeverity: { severity: string; count: number }[];
  totalHighCritical: number;
  unmitigatedCount: number;
}

export function analyzeQ026(): Q026Data {
  const p = getPortfolio();

  // Filter high/critical risks that are not fully mitigated
  const redFlags: RedFlagRisk[] = p.risks
    .filter(
      (r) =>
        (r.severity === "high" || r.severity === "critical") &&
        r.mitigation_status !== "resolved"
    )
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
      if (a.severity === "critical" && b.severity !== "critical") return -1;
      if (b.severity === "critical" && a.severity !== "critical") return 1;
      return 0;
    });

  // Group by initiative
  const initMap = new Map<string, { id: string; name: string; count: number; risks: RedFlagRisk[] }>();
  for (const rf of redFlags) {
    if (!initMap.has(rf.initiativeId)) {
      initMap.set(rf.initiativeId, {
        id: rf.initiativeId,
        name: rf.initiativeName,
        count: 0,
        risks: [],
      });
    }
    const group = initMap.get(rf.initiativeId)!;
    group.count++;
    group.risks.push(rf);
  }
  const byInitiative = [...initMap.values()].sort((a, b) => b.count - a.count);

  // By severity
  const sevMap = new Map<string, number>();
  for (const rf of redFlags) {
    sevMap.set(rf.severity, (sevMap.get(rf.severity) ?? 0) + 1);
  }
  const bySeverity = [...sevMap.entries()].map(([severity, count]) => ({
    severity,
    count,
  }));

  const unmitigatedCount = redFlags.filter(
    (r) => r.mitigationStatus === "escalated" || r.mitigationStatus === "mitigating"
  ).length;

  return {
    redFlags,
    byInitiative,
    bySeverity,
    totalHighCritical: redFlags.length,
    unmitigatedCount,
  };
}

export function getQ026Findings(): ReportFindings<Q026Data> {
  const data = analyzeQ026();

  const criticalCount = data.redFlags.filter((r) => r.severity === "critical").length;
  const headline = `${data.totalHighCritical} high/critical risks flagged; ${criticalCount} critical requiring immediate action`;

  const keyFindings = [
    ...data.redFlags
      .filter((r) => r.severity === "critical")
      .slice(0, 3)
      .map((r) => ({
        text: `CRITICAL: ${r.initiativeName} — ${r.description}`,
        severity: "critical" as const,
      })),
    ...data.redFlags
      .filter((r) => r.severity === "high")
      .slice(0, 2)
      .map((r) => ({
        text: `HIGH: ${r.initiativeName} — ${r.description}`,
        severity: "warning" as const,
      })),
  ];

  return { questionId: "q-026", headline, keyFindings, data };
}
