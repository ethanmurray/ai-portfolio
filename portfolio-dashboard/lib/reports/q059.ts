import { getPortfolio, computeAllInitiativeMetrics } from "./shared";
import type { ReportFindings } from "./types";

export interface BlockedInitiative {
  id: string;
  name: string;
  department: string;
  status: string;
  blockedById: string | null;
  blockedByName: string | null;
  resourceGap: string | null;
  dataScientists: number;
  engineers: number;
  clinicalLiaisons: number;
  totalStaff: number;
  budgetSpent: number;
  budgetAllocated: number;
  budgetUtilization: number;
}

export interface ResourceSummary {
  totalDataScientists: number;
  totalEngineers: number;
  totalClinicalLiaisons: number;
  totalStaff: number;
}

export interface Q059Data {
  allInitiatives: BlockedInitiative[];
  blockedByDependency: BlockedInitiative[];
  resourceConstrained: BlockedInitiative[];
  resources: ResourceSummary;
  blockChains: { root: string; rootName: string; blocked: string[] }[];
}

export function analyzeQ059(): Q059Data {
  const p = getPortfolio();
  const metrics = computeAllInitiativeMetrics();
  const metricsMap = new Map(metrics.map((m) => [m.id, m]));

  const allInitiatives: BlockedInitiative[] = p.initiatives.map((init) => {
    const res = p.resource_allocation.find(
      (r) => r.initiative_id === init.id
    );
    const blockedByInit = res?.blocked_by
      ? p.initiatives.find((i) => i.id === res.blocked_by)
      : null;

    const totalStaff =
      (res?.data_scientists ?? 0) +
      (res?.engineers ?? 0) +
      (res?.clinical_liaisons ?? 0);

    // Resource gap detection
    let resourceGap: string | null = null;
    if (totalStaff === 0) resourceGap = "No dedicated staff allocated";
    else if ((res?.engineers ?? 0) === 0 && init.status === "pilot")
      resourceGap = "No engineering support for active pilot";
    else if ((res?.data_scientists ?? 0) === 0 && init.status !== "production")
      resourceGap = "No data science support";

    return {
      id: init.id,
      name: init.name,
      department: init.department,
      status: init.status,
      blockedById: res?.blocked_by ?? null,
      blockedByName: blockedByInit?.name ?? null,
      resourceGap,
      dataScientists: res?.data_scientists ?? 0,
      engineers: res?.engineers ?? 0,
      clinicalLiaisons: res?.clinical_liaisons ?? 0,
      totalStaff,
      budgetSpent: init.budget_spent,
      budgetAllocated: init.budget_allocated,
      budgetUtilization:
        init.budget_allocated > 0
          ? init.budget_spent / init.budget_allocated
          : 0,
    };
  });

  const blockedByDependency = allInitiatives.filter(
    (i) => i.blockedById !== null
  );
  const resourceConstrained = allInitiatives.filter(
    (i) => i.resourceGap !== null
  );

  // Build block chains
  const chainMap = new Map<string, string[]>();
  for (const blocked of blockedByDependency) {
    const root = blocked.blockedById!;
    if (!chainMap.has(root)) chainMap.set(root, []);
    chainMap.get(root)!.push(blocked.name);
  }
  const blockChains = [...chainMap.entries()].map(([rootId, blocked]) => ({
    root: rootId,
    rootName:
      allInitiatives.find((i) => i.id === rootId)?.name ?? rootId,
    blocked,
  }));

  const resources: ResourceSummary = {
    totalDataScientists: allInitiatives.reduce(
      (s, i) => s + i.dataScientists,
      0
    ),
    totalEngineers: allInitiatives.reduce((s, i) => s + i.engineers, 0),
    totalClinicalLiaisons: allInitiatives.reduce(
      (s, i) => s + i.clinicalLiaisons,
      0
    ),
    totalStaff: allInitiatives.reduce((s, i) => s + i.totalStaff, 0),
  };

  return {
    allInitiatives,
    blockedByDependency,
    resourceConstrained,
    resources,
    blockChains,
  };
}

export function getQ059Findings(): ReportFindings<Q059Data> {
  const data = analyzeQ059();

  const headline = `${data.blockedByDependency.length} initiatives blocked by dependencies; ${data.resourceConstrained.length} resource-constrained`;

  const keyFindings = [
    ...data.blockedByDependency.map((i) => ({
      text: `${i.name} blocked by ${i.blockedByName} — cannot advance until dependency resolves`,
      severity: "critical" as const,
    })),
    ...data.resourceConstrained.slice(0, 3).map((i) => ({
      text: `${i.name}: ${i.resourceGap}`,
      severity: "warning" as const,
    })),
  ];

  return { questionId: "q-059", headline, keyFindings, data };
}
