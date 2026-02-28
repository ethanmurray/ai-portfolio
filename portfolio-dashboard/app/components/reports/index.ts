import { lazy } from "react";
import type { ReportFindings } from "@/lib/reports/types";
import { getQ001Findings } from "@/lib/reports/q001";

export interface ReportRegistryEntry {
  component: React.LazyExoticComponent<React.ComponentType>;
  getFindings: () => ReportFindings;
}

export const reportRegistry: Record<string, ReportRegistryEntry> = {
  "q-001": {
    component: lazy(() => import("./Q001Report")),
    getFindings: getQ001Findings,
  },
};
