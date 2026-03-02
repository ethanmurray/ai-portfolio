import { getPortfolio } from "./shared";
import type { ReportFindings } from "./types";

export interface CategoryGroup {
  category: string;
  initiatives: { id: string; name: string; department: string; vendor: string; departments: string[] }[];
  vendors: string[];
  departments: string[];
}

export interface OverlapPair {
  initA: string;
  initB: string;
  nameA: string;
  nameB: string;
  sharedDepartments: string[];
  sameCategory: boolean;
  sameVendor: boolean;
}

export interface Q003Data {
  categoryGroups: CategoryGroup[];
  overlaps: OverlapPair[];
  totalDuplicationRisk: number;
  categoriesWithMultipleInitiatives: number;
}

export function analyzeQ003(): Q003Data {
  const p = getPortfolio();

  // Group by category
  const catMap = new Map<string, CategoryGroup>();
  for (const init of p.initiatives) {
    const cat = init.category || "Uncategorized";
    if (!catMap.has(cat)) {
      catMap.set(cat, { category: cat, initiatives: [], vendors: [], departments: [] });
    }
    const group = catMap.get(cat)!;
    group.initiatives.push({
      id: init.id,
      name: init.name,
      department: init.department,
      vendor: init.vendor,
      departments: init.departments || [init.department],
    });
  }

  // Compute unique vendors and departments per category
  for (const group of catMap.values()) {
    group.vendors = [...new Set(group.initiatives.map((i) => i.vendor))];
    group.departments = [
      ...new Set(group.initiatives.flatMap((i) => i.departments)),
    ];
  }

  const categoryGroups = [...catMap.values()].sort(
    (a, b) => b.initiatives.length - a.initiatives.length
  );

  // Find department overlaps between initiatives in same category
  const overlaps: OverlapPair[] = [];
  for (const group of categoryGroups) {
    const inits = group.initiatives;
    for (let i = 0; i < inits.length; i++) {
      for (let j = i + 1; j < inits.length; j++) {
        const a = inits[i];
        const b = inits[j];
        const sharedDepts = a.departments.filter((d) =>
          b.departments.includes(d)
        );
        if (sharedDepts.length > 0) {
          overlaps.push({
            initA: a.id,
            initB: b.id,
            nameA: a.name,
            nameB: b.name,
            sharedDepartments: sharedDepts,
            sameCategory: true,
            sameVendor: a.vendor === b.vendor,
          });
        }
      }
    }
  }

  const categoriesWithMultipleInitiatives = categoryGroups.filter(
    (g) => g.initiatives.length > 1
  ).length;

  return {
    categoryGroups,
    overlaps,
    totalDuplicationRisk: overlaps.length,
    categoriesWithMultipleInitiatives,
  };
}

export function getQ003Findings(): ReportFindings<Q003Data> {
  const data = analyzeQ003();

  const headline = `${data.categoriesWithMultipleInitiatives} categories have multiple initiatives; ${data.totalDuplicationRisk} department overlap${data.totalDuplicationRisk === 1 ? "" : "s"} detected`;

  const keyFindings = [
    ...data.overlaps.slice(0, 3).map((o) => ({
      text: `${o.nameA} and ${o.nameB} overlap in ${o.sharedDepartments.join(", ")}${o.sameVendor ? " (same vendor)" : ""}`,
      severity: "warning" as const,
    })),
    ...(data.totalDuplicationRisk === 0
      ? [
          {
            text: "No department-level duplication detected across initiative categories",
            severity: "positive" as const,
          },
        ]
      : []),
  ];

  return { questionId: "q-003", headline, keyFindings, data };
}
