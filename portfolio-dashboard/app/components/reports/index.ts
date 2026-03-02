import { lazy } from "react";
import type { ReportFindings } from "@/lib/reports/types";
import { getQ001Findings } from "@/lib/reports/q001";
import { getQ002Findings } from "@/lib/reports/q002";
import { getQ003Findings } from "@/lib/reports/q003";
import { getQ014Findings } from "@/lib/reports/q014";
import { getQ015Findings } from "@/lib/reports/q015";
import { getQ016Findings } from "@/lib/reports/q016";
import { getQ026Findings } from "@/lib/reports/q026";
import { getQ027Findings } from "@/lib/reports/q027";
import { getQ028Findings } from "@/lib/reports/q028";
import { getQ029Findings } from "@/lib/reports/q029";
import { getQ039Findings } from "@/lib/reports/q039";
import { getQ040Findings } from "@/lib/reports/q040";
import { getQ041Findings } from "@/lib/reports/q041";
import { getQ051Findings } from "@/lib/reports/q051";
import { getQ052Findings } from "@/lib/reports/q052";
import { getQ059Findings } from "@/lib/reports/q059";
import { getQ060Findings } from "@/lib/reports/q060";
import { getQ061Findings } from "@/lib/reports/q061";

export interface CannedReportProps {
  onInitiativeClick?: (initiativeId: string) => void;
}

export interface ReportRegistryEntry {
  component: React.LazyExoticComponent<React.ComponentType<CannedReportProps>>;
  getFindings: () => ReportFindings;
}

export const reportRegistry: Record<string, ReportRegistryEntry> = {
  "q-001": {
    component: lazy(() => import("./Q001Report")),
    getFindings: getQ001Findings,
  },
  "q-002": {
    component: lazy(() => import("./Q002Report")),
    getFindings: getQ002Findings,
  },
  "q-003": {
    component: lazy(() => import("./Q003Report")),
    getFindings: getQ003Findings,
  },
  "q-014": {
    component: lazy(() => import("./Q014Report")),
    getFindings: getQ014Findings,
  },
  "q-015": {
    component: lazy(() => import("./Q015Report")),
    getFindings: getQ015Findings,
  },
  "q-016": {
    component: lazy(() => import("./Q016Report")),
    getFindings: getQ016Findings,
  },
  "q-026": {
    component: lazy(() => import("./Q026Report")),
    getFindings: getQ026Findings,
  },
  "q-027": {
    component: lazy(() => import("./Q027Report")),
    getFindings: getQ027Findings,
  },
  "q-028": {
    component: lazy(() => import("./Q028Report")),
    getFindings: getQ028Findings,
  },
  "q-029": {
    component: lazy(() => import("./Q029Report")),
    getFindings: getQ029Findings,
  },
  "q-039": {
    component: lazy(() => import("./Q039Report")),
    getFindings: getQ039Findings,
  },
  "q-040": {
    component: lazy(() => import("./Q040Report")),
    getFindings: getQ040Findings,
  },
  "q-041": {
    component: lazy(() => import("./Q041Report")),
    getFindings: getQ041Findings,
  },
  "q-051": {
    component: lazy(() => import("./Q051Report")),
    getFindings: getQ051Findings,
  },
  "q-052": {
    component: lazy(() => import("./Q052Report")),
    getFindings: getQ052Findings,
  },
  "q-059": {
    component: lazy(() => import("./Q059Report")),
    getFindings: getQ059Findings,
  },
  "q-060": {
    component: lazy(() => import("./Q060Report")),
    getFindings: getQ060Findings,
  },
  "q-061": {
    component: lazy(() => import("./Q061Report")),
    getFindings: getQ061Findings,
  },
};
