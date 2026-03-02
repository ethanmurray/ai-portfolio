import { getPortfolio } from "./shared";
import type { ReportFindings } from "./types";

export interface DepartmentCoverage {
  department: string;
  initiativeCount: number;
  initiatives: { id: string; name: string; status: string }[];
  hasProduction: boolean;
  hasPilot: boolean;
}

export interface Q041Data {
  departments: DepartmentCoverage[];
  wellServed: DepartmentCoverage[];
  underserved: DepartmentCoverage[];
  zeroCoverage: string[];
  averageInitiativesPerDept: number;
}

export function analyzeQ041(): Q041Data {
  const p = getPortfolio();

  // Collect all departments mentioned across all initiatives
  const deptMap = new Map<string, DepartmentCoverage>();

  for (const init of p.initiatives) {
    const depts = init.departments || [init.department];
    for (const dept of depts) {
      if (!deptMap.has(dept)) {
        deptMap.set(dept, {
          department: dept,
          initiativeCount: 0,
          initiatives: [],
          hasProduction: false,
          hasPilot: false,
        });
      }
      const entry = deptMap.get(dept)!;
      entry.initiativeCount++;
      entry.initiatives.push({
        id: init.id,
        name: init.name,
        status: init.status,
      });
      if (init.status === "production" || init.status === "scaling")
        entry.hasProduction = true;
      if (init.status === "pilot") entry.hasPilot = true;
    }
  }

  const departments = [...deptMap.values()].sort(
    (a, b) => b.initiativeCount - a.initiativeCount
  );

  // Well served: 3+ initiatives or has production
  const wellServed = departments.filter(
    (d) => d.initiativeCount >= 3 || d.hasProduction
  );

  // Underserved: only 1 initiative, no production
  const underserved = departments.filter(
    (d) => d.initiativeCount <= 1 && !d.hasProduction
  );

  // Departments with zero coverage (not in any initiative)
  // We can only report what's in the data — if a department isn't listed, we can note that
  const zeroCoverage: string[] = [];

  const averageInitiativesPerDept =
    departments.length > 0
      ? departments.reduce((s, d) => s + d.initiativeCount, 0) /
        departments.length
      : 0;

  return {
    departments,
    wellServed,
    underserved,
    zeroCoverage,
    averageInitiativesPerDept,
  };
}

export function getQ041Findings(): ReportFindings<Q041Data> {
  const data = analyzeQ041();

  const headline = `${data.departments.length} departments with AI coverage; ${data.underserved.length} underserved`;

  const keyFindings = [
    ...data.wellServed.slice(0, 2).map((d) => ({
      text: `${d.department}: ${d.initiativeCount} initiatives (${d.hasProduction ? "has production" : "pilot only"})`,
      severity: "positive" as const,
    })),
    ...data.underserved.slice(0, 3).map((d) => ({
      text: `${d.department}: only ${d.initiativeCount} initiative${d.initiativeCount === 1 ? "" : "s"}, no production deployment`,
      severity: "warning" as const,
    })),
  ];

  return { questionId: "q-041", headline, keyFindings, data };
}
