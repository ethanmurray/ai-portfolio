import { getPortfolio } from "./shared";
import type { ReportFindings } from "./types";

export interface ValidationStatus {
  initiativeId: string;
  initiativeName: string;
  department: string;
  riskType: string;
  lastReviewed: string;
  daysSinceReview: number;
  isStale: boolean;
  severity: string;
}

export interface Q027Data {
  validationStatuses: ValidationStatus[];
  staleValidations: ValidationStatus[];
  currentValidations: ValidationStatus[];
  oldestReview: ValidationStatus | null;
  averageDaysSinceReview: number;
}

export function analyzeQ027(): Q027Data {
  const p = getPortfolio();
  const now = new Date("2026-02-27");

  const validationStatuses: ValidationStatus[] = p.risks.map((r) => {
    const init = p.initiatives.find((i) => i.id === r.initiative_id);
    const reviewDate = new Date(r.last_reviewed);
    const daysSinceReview = Math.round(
      (now.getTime() - reviewDate.getTime()) / (24 * 60 * 60 * 1000)
    );

    return {
      initiativeId: r.initiative_id,
      initiativeName: init?.name ?? r.initiative_id,
      department: init?.department ?? "Unknown",
      riskType: r.risk_type,
      lastReviewed: r.last_reviewed,
      daysSinceReview,
      isStale: daysSinceReview > 90,
      severity: r.severity,
    };
  });

  const sorted = [...validationStatuses].sort(
    (a, b) => b.daysSinceReview - a.daysSinceReview
  );

  const staleValidations = sorted.filter((v) => v.isStale);
  const currentValidations = sorted.filter((v) => !v.isStale);
  const oldestReview = sorted.length > 0 ? sorted[0] : null;
  const averageDaysSinceReview =
    sorted.length > 0
      ? sorted.reduce((s, v) => s + v.daysSinceReview, 0) / sorted.length
      : 0;

  return {
    validationStatuses: sorted,
    staleValidations,
    currentValidations,
    oldestReview,
    averageDaysSinceReview,
  };
}

export function getQ027Findings(): ReportFindings<Q027Data> {
  const data = analyzeQ027();

  const headline =
    data.staleValidations.length > 0
      ? `${data.staleValidations.length} risk validation${data.staleValidations.length === 1 ? "" : "s"} overdue (>90 days); average review age: ${Math.round(data.averageDaysSinceReview)} days`
      : `All ${data.validationStatuses.length} risk validations current; average review age: ${Math.round(data.averageDaysSinceReview)} days`;

  const keyFindings =
    data.staleValidations.length > 0
      ? data.staleValidations.slice(0, 3).map((v) => ({
          text: `${v.initiativeName}: ${v.riskType} risk last reviewed ${v.daysSinceReview} days ago`,
          severity: "warning" as const,
        }))
      : [
          {
            text: `Governance is strong — all risk validations reviewed within 90 days. Oldest review: ${data.oldestReview?.daysSinceReview ?? 0} days ago`,
            severity: "positive" as const,
          },
        ];

  return { questionId: "q-027", headline, keyFindings, data };
}
