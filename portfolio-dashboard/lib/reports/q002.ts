import {
  getPortfolio,
  getMetricsForInitiative,
  type RawInitiative,
} from "./shared";
import type { ReportFindings } from "./types";

export interface PilotInitiative {
  id: string;
  name: string;
  department: string;
  monthsInPilot: number;
  adoptionRate: number;
  roiCumulative: number;
  budgetSpent: number;
  budgetAllocated: number;
  userSatisfaction: number;
  adoptionTrend: "up" | "down" | "flat";
  status: "stuck" | "advancing" | "early";
}

export interface Q002Data {
  pilots: PilotInitiative[];
  stuckPilots: PilotInitiative[];
  advancingPilots: PilotInitiative[];
  earlyPilots: PilotInitiative[];
  averageMonthsInPilot: number;
}

export function analyzeQ002(): Q002Data {
  const p = getPortfolio();
  const now = new Date("2026-02-27");

  const pilotInits = p.initiatives.filter(
    (i) => i.status === "pilot" || i.status === "stalled"
  );

  const pilots: PilotInitiative[] = pilotInits.map((init: RawInitiative) => {
    const startDate = new Date(init.start_date);
    const monthsInPilot = Math.round(
      (now.getTime() - startDate.getTime()) / (30.44 * 24 * 60 * 60 * 1000)
    );

    const metrics = getMetricsForInitiative(init.id);
    const latest = metrics[metrics.length - 1];
    const prev = metrics.length >= 2 ? metrics[metrics.length - 2] : null;

    let adoptionTrend: "up" | "down" | "flat" = "flat";
    if (prev) {
      const diff = latest.adoption_rate - prev.adoption_rate;
      if (diff > 0.02) adoptionTrend = "up";
      else if (diff < -0.02) adoptionTrend = "down";
    }

    // Stuck: >6 months AND (low adoption OR negative ROI OR stalled)
    const isStuck =
      monthsInPilot > 6 &&
      (latest.adoption_rate < 0.4 ||
        latest.roi_cumulative < 0 ||
        init.status === "stalled");

    // Advancing: good adoption + positive ROI trend
    const isAdvancing =
      latest.adoption_rate > 0.5 &&
      latest.roi_cumulative > 0 &&
      adoptionTrend !== "down";

    const status: "stuck" | "advancing" | "early" = isStuck
      ? "stuck"
      : isAdvancing
        ? "advancing"
        : "early";

    return {
      id: init.id,
      name: init.name,
      department: init.department,
      monthsInPilot,
      adoptionRate: latest.adoption_rate,
      roiCumulative: latest.roi_cumulative,
      budgetSpent: init.budget_spent,
      budgetAllocated: init.budget_allocated,
      userSatisfaction: latest.user_satisfaction,
      adoptionTrend,
      status,
    };
  });

  const stuckPilots = pilots.filter((p) => p.status === "stuck");
  const advancingPilots = pilots.filter((p) => p.status === "advancing");
  const earlyPilots = pilots.filter((p) => p.status === "early");
  const averageMonthsInPilot =
    pilots.length > 0
      ? pilots.reduce((s, p) => s + p.monthsInPilot, 0) / pilots.length
      : 0;

  return { pilots, stuckPilots, advancingPilots, earlyPilots, averageMonthsInPilot };
}

export function getQ002Findings(): ReportFindings<Q002Data> {
  const data = analyzeQ002();

  const headline = `${data.pilots.length} initiatives in pilot/stalled status; ${data.stuckPilots.length} stuck in pilot purgatory`;

  const keyFindings = [
    ...data.stuckPilots.map((p) => ({
      text: `${p.name}: ${p.monthsInPilot} months in pilot, ${(p.adoptionRate * 100).toFixed(0)}% adoption — needs go/no-go decision`,
      severity: "critical" as const,
    })),
    ...data.advancingPilots.map((p) => ({
      text: `${p.name}: advancing well at ${(p.adoptionRate * 100).toFixed(0)}% adoption after ${p.monthsInPilot} months`,
      severity: "positive" as const,
    })),
  ];

  return { questionId: "q-002", headline, keyFindings, data };
}
