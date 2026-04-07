"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import { analyzeQ026 } from "@/lib/reports/q026";
import {
  MetricCard,
  CalloutBox,
  StatusBadge,
  severityBadgeStyles,
  severityColors,
  useChartColors,
} from "./shared";

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q026Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ026(), []);
  const chart = useChartColors();

  const chartData = data.byInitiative.map((g) => ({
    id: g.id,
    name: g.name.length > 25 ? g.name.slice(0, 23) + "..." : g.name,
    fullName: g.name,
    count: g.count,
    critical: g.risks.filter((r) => r.severity === "critical").length,
    high: g.risks.filter((r) => r.severity === "high").length,
  }));

  const criticalRisks = data.redFlags.filter((r) => r.severity === "critical");
  const highRisks = data.redFlags.filter((r) => r.severity === "high");

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.totalHighCritical} high/critical risks identified.{" "}
        {criticalRisks.length > 0 && (
          <span className="text-red-400">
            {criticalRisks.length} critical risk{criticalRisks.length === 1 ? "" : "s"} requiring immediate action.{" "}
          </span>
        )}
        {data.unmitigatedCount > 0 && (
          <span className="text-amber-400">
            {data.unmitigatedCount} actively being mitigated or escalated.
          </span>
        )}
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Critical Risks" value={`${criticalRisks.length}`} detail="immediate action needed" />
        <MetricCard label="High Risks" value={`${highRisks.length}`} detail="close monitoring needed" />
        <MetricCard label="Initiatives Affected" value={`${data.byInitiative.length}`} />
        <MetricCard label="Being Mitigated" value={`${data.unmitigatedCount}`} />
      </div>

      {/* Risks by Initiative */}
      {chartData.length > 0 && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
            Risk Severity by Initiative
          </h3>
          <ResponsiveContainer width="100%" height={Math.max(250, chartData.length * 35)}>
            <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
              <XAxis type="number" tick={{ fill: chart.tick, fontSize: 12 }} axisLine={{ stroke: chart.axis }} tickLine={false} />
              <YAxis type="category" dataKey="name" width={200} tick={{ fill: chart.tickLabel, fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
                      <p className="text-sm font-medium text-gray-200 mb-1">{d.fullName}</p>
                      <p className="text-xs text-red-400">{d.critical} critical</p>
                      <p className="text-xs text-orange-400">{d.high} high</p>
                    </div>
                  );
                }}
                cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
              />
              <Bar
                dataKey="count"
                radius={[0, 4, 4, 0]}
                barSize={20}
                cursor={onInitiativeClick ? "pointer" : undefined}
                onClick={(_data: unknown, index: number) => {
                  if (onInitiativeClick && chartData[index]) onInitiativeClick(chartData[index].id);
                }}
              >
                {chartData.map((entry) => (
                  <Cell key={entry.fullName} fill={entry.critical > 0 ? "#ef4444" : "#f97316"} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Critical Risks */}
      {criticalRisks.length > 0 && (
        <CalloutBox type="critical" title="Immediate Action Required">
          <div className="space-y-4">
            {criticalRisks.map((r, idx) => (
              <div key={idx}>
                <button
                  onClick={() => onInitiativeClick?.(r.initiativeId)}
                  className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left"
                >
                  {r.initiativeName}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  <StatusBadge status={r.severity} map={severityBadgeStyles} />{" "}
                  {r.riskType} — {r.description}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Status: {r.mitigationStatus} | Last reviewed: {r.lastReviewed}
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* High Risks */}
      {highRisks.length > 0 && (
        <CalloutBox type="warning" title="High Severity Risks">
          <div className="space-y-4">
            {highRisks.map((r, idx) => (
              <div key={idx}>
                <button
                  onClick={() => onInitiativeClick?.(r.initiativeId)}
                  className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left"
                >
                  {r.initiativeName}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  {r.riskType} — {r.description}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  Status: {r.mitigationStatus} | Last reviewed: {r.lastReviewed}
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {data.totalHighCritical === 0 && (
        <CalloutBox type="positive" title="No Red Flags">
          <p className="text-sm text-gray-400">
            No high or critical severity risks requiring immediate action. Continue
            regular monitoring through the risk governance process.
          </p>
        </CalloutBox>
      )}

      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-blue-400 uppercase tracking-widest mb-4">
          Recommendation
        </h3>
        <div className="text-[17px] leading-relaxed text-gray-200 space-y-4">
          {criticalRisks.length > 0 ? (
            <p>
              <strong className="text-red-400">Escalate immediately:</strong> The{" "}
              {criticalRisks.length} critical risk{criticalRisks.length === 1 ? "" : "s"} should
              be reviewed at the next executive safety committee meeting. Each needs
              a documented mitigation plan with owner and deadline within 14 days.
            </p>
          ) : (
            <p>
              Risk posture is manageable. Continue standard governance review cycles
              and ensure all {highRisks.length > 0 ? "high severity" : ""} risks have
              active mitigation plans.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
