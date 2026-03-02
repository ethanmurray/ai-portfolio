import { getPortfolio } from "./shared";
import type { ReportFindings } from "./types";

export interface VendorExposure {
  vendor: string;
  initiativeCount: number;
  initiatives: { id: string; name: string; status: string; department: string }[];
  totalBudgetAllocated: number;
  totalBudgetSpent: number;
  departments: string[];
  concentrationRisk: "high" | "medium" | "low";
}

export interface Q060Data {
  vendors: VendorExposure[];
  highConcentration: VendorExposure[];
  totalVendors: number;
  totalSpend: number;
  topVendorShare: number; // percentage of spend by top vendor
}

export function analyzeQ060(): Q060Data {
  const p = getPortfolio();

  const vendorMap = new Map<string, VendorExposure>();

  for (const init of p.initiatives) {
    const vendor = init.vendor || "Unknown";
    if (!vendorMap.has(vendor)) {
      vendorMap.set(vendor, {
        vendor,
        initiativeCount: 0,
        initiatives: [],
        totalBudgetAllocated: 0,
        totalBudgetSpent: 0,
        departments: [],
        concentrationRisk: "low",
      });
    }
    const entry = vendorMap.get(vendor)!;
    entry.initiativeCount++;
    entry.initiatives.push({
      id: init.id,
      name: init.name,
      status: init.status,
      department: init.department,
    });
    entry.totalBudgetAllocated += init.budget_allocated;
    entry.totalBudgetSpent += init.budget_spent;
    const depts = init.departments || [init.department];
    for (const d of depts) {
      if (!entry.departments.includes(d)) entry.departments.push(d);
    }
  }

  const totalSpend = p.initiatives.reduce(
    (s, i) => s + i.budget_spent,
    0
  );

  // Assign concentration risk
  for (const entry of vendorMap.values()) {
    const spendShare = totalSpend > 0 ? entry.totalBudgetSpent / totalSpend : 0;
    if (entry.initiativeCount >= 3 || spendShare > 0.2)
      entry.concentrationRisk = "high";
    else if (entry.initiativeCount >= 2 || spendShare > 0.1)
      entry.concentrationRisk = "medium";
  }

  const vendors = [...vendorMap.values()].sort(
    (a, b) => b.totalBudgetSpent - a.totalBudgetSpent
  );

  const highConcentration = vendors.filter(
    (v) => v.concentrationRisk === "high"
  );

  const topVendorShare =
    vendors.length > 0 && totalSpend > 0
      ? vendors[0].totalBudgetSpent / totalSpend
      : 0;

  return {
    vendors,
    highConcentration,
    totalVendors: vendors.length,
    totalSpend,
    topVendorShare,
  };
}

export function getQ060Findings(): ReportFindings<Q060Data> {
  const data = analyzeQ060();

  const headline = `${data.totalVendors} vendors; ${data.highConcentration.length} with high concentration risk; top vendor = ${(data.topVendorShare * 100).toFixed(0)}% of spend`;

  const keyFindings = [
    ...data.highConcentration.map((v) => ({
      text: `${v.vendor}: ${v.initiativeCount} initiatives, $${(v.totalBudgetSpent / 1_000_000).toFixed(1)}M spent across ${v.departments.length} departments`,
      severity: "warning" as const,
    })),
    ...(data.highConcentration.length === 0
      ? [
          {
            text: "Vendor concentration is well-distributed — no single vendor dominates the portfolio",
            severity: "positive" as const,
          },
        ]
      : []),
  ];

  return { questionId: "q-060", headline, keyFindings, data };
}
