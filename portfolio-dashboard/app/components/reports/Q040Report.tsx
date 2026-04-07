"use client";

import { useMemo } from "react";
import {
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
  ReferenceLine,
} from "recharts";
import { analyzeQ040 } from "@/lib/reports/q040";
import { MetricCard, CalloutBox, useChartColors } from "./shared";

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q040Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ040(), []);
  const chart = useChartColors();

  const chartData = data.initiatives.map((i) => ({
    id: i.id,
    name: i.name,
    errorRate: i.errorRate,
    satisfaction: i.userSatisfaction,
    adoption: i.adoptionRate,
    status: i.primaryIssue,
  }));

  const dotColor = (issue: string) => {
    if (issue.includes("High error rate with")) return "#ef4444";
    if (issue.includes("High error") || issue.includes("Low user")) return "#f97316";
    if (issue.includes("Elevated")) return "#f59e0b";
    return "#22c55e";
  };

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.brokenWorkflows.length > 0 ? (
          <span className="text-red-400">
            {data.brokenWorkflows.length} workflow{data.brokenWorkflows.length === 1 ? " is" : "s are"} broken
            (high error rate + low satisfaction).{" "}
          </span>
        ) : (
          <span className="text-green-400">No broken workflows detected. </span>
        )}
        {data.atRisk.length} at risk. {data.healthy.length} healthy.
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Broken" value={`${data.brokenWorkflows.length}`} detail="high error + low satisfaction" />
        <MetricCard label="At Risk" value={`${data.atRisk.length}`} detail="elevated issues" />
        <MetricCard label="Healthy" value={`${data.healthy.length}`} detail="operating well" />
        <MetricCard
          label="Worst Error Rate"
          value={data.initiatives[0] ? `${(data.initiatives[0].errorRate * 100).toFixed(1)}%` : "N/A"}
          detail={data.initiatives[0]?.name.split(" ").slice(0, 3).join(" ") ?? ""}
        />
      </div>

      {/* Scatter Plot */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Error Rate vs. User Satisfaction
        </h3>
        <p className="text-xs text-gray-500 mb-5">
          Bottom-right quadrant (high error + low satisfaction) = broken workflows
        </p>
        <ResponsiveContainer width="100%" height={380}>
          <ScatterChart margin={{ top: 10, right: 20, bottom: 20, left: 10 }}>
            <XAxis
              type="number"
              dataKey="errorRate"
              name="Error Rate"
              tick={{ fill: chart.tick, fontSize: 12 }}
              axisLine={{ stroke: chart.axis }}
              tickLine={false}
              tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`}
              label={{ value: "Error Rate", position: "insideBottom", offset: -10, style: { fill: chart.labelFill, fontSize: 11 } }}
            />
            <YAxis
              type="number"
              dataKey="satisfaction"
              name="Satisfaction"
              tick={{ fill: chart.tick, fontSize: 12 }}
              axisLine={{ stroke: chart.axis }}
              tickLine={false}
              domain={[1, 5]}
              label={{ value: "User Satisfaction", angle: -90, position: "insideLeft", style: { fill: chart.labelFill, fontSize: 11 } }}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
                    <p className="text-sm font-medium text-gray-200 mb-1">{d.name}</p>
                    <p className="text-xs text-gray-400">Error: {(d.errorRate * 100).toFixed(1)}%</p>
                    <p className="text-xs text-gray-400">Satisfaction: {d.satisfaction.toFixed(1)}/5</p>
                    <p className="text-xs text-gray-400">Issue: {d.status}</p>
                  </div>
                );
              }}
            />
            <ReferenceLine x={0.08} stroke="#ef4444" strokeDasharray="4 4" />
            <ReferenceLine y={3.5} stroke="#f59e0b" strokeDasharray="4 4" />
            <Scatter
              data={chartData}
              cursor={onInitiativeClick ? "pointer" : undefined}
              onClick={(point: { id?: string }) => {
                if (onInitiativeClick && point?.id) onInitiativeClick(point.id);
              }}
            >
              {chartData.map((entry) => (
                <Cell key={entry.id} fill={dotColor(entry.status)} r={8} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* Broken Workflows */}
      {data.brokenWorkflows.length > 0 && (
        <CalloutBox type="critical" title="Broken Workflows">
          <div className="space-y-4">
            {data.brokenWorkflows.map((i) => (
              <div key={i.id}>
                <button onClick={() => onInitiativeClick?.(i.id)} className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left">
                  {i.name}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  Error rate: {(i.errorRate * 100).toFixed(1)}%. Satisfaction: {i.userSatisfaction.toFixed(1)}/5.
                  Adoption: {(i.adoptionRate * 100).toFixed(0)}%.
                  <span className="text-red-400 ml-1">{i.primaryIssue}.</span>
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* At Risk */}
      {data.atRisk.length > 0 && (
        <CalloutBox type="warning" title="At Risk">
          <div className="space-y-4">
            {data.atRisk.slice(0, 5).map((i) => (
              <div key={i.id}>
                <button onClick={() => onInitiativeClick?.(i.id)} className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left">
                  {i.name}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  {i.primaryIssue}. Error: {(i.errorRate * 100).toFixed(1)}%. Satisfaction: {i.userSatisfaction.toFixed(1)}/5.
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-blue-400 uppercase tracking-widest mb-4">
          Recommendation
        </h3>
        <div className="text-[17px] leading-relaxed text-gray-200 space-y-4">
          {data.brokenWorkflows.length > 0 && (
            <p>
              <strong className="text-red-400">Immediate workflow review:</strong>{" "}
              {data.brokenWorkflows.map((i) => i.name).join(", ")} have both high
              error rates and low user satisfaction. This combination suggests
              fundamental workflow integration problems. Conduct user observation
              sessions and error log analysis within 30 days.
            </p>
          )}
          <p>
            For initiatives with elevated error rates, investigate the root causes —
            common issues include poor EHR integration, insufficient training, or
            model performance degradation.
          </p>
        </div>
      </div>
    </div>
  );
}
