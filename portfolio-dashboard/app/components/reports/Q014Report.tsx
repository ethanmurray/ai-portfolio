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
import { analyzeQ014 } from "@/lib/reports/q014";
import { formatDollars, MetricCard, CalloutBox, statusColors, useChartColors } from "./shared";

function ValueTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: { name: string; q1Roi: number; hours: number; status: string } }[];
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
      <p className="text-sm font-medium text-gray-200 mb-1">{d.name}</p>
      <p className="text-xs text-gray-400">Q1 ROI: {formatDollars(d.q1Roi)}</p>
      <p className="text-xs text-gray-400">Hours Saved: {d.hours.toLocaleString()}</p>
    </div>
  );
}

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q014Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ014(), []);
  const chart = useChartColors();

  const chartData = data.initiatives
    .filter((i) => i.q1RoiDelta !== 0)
    .slice(0, 20)
    .map((i) => ({
      id: i.id,
      name: i.name.length > 30 ? i.name.slice(0, 28) + "..." : i.name,
      fullName: i.name,
      q1Roi: i.q1RoiDelta,
      hours: i.hoursSaved,
      status: i.status,
    }));

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        Q1 2026 (Jan–Feb): {data.initiatives.filter((i) => i.q1RoiDelta > 0).length} initiatives
        created value, generating {formatDollars(data.totalQ1ROI)} in combined ROI and saving{" "}
        {data.totalHoursSaved.toLocaleString()} hours.
        {data.negativeContributors.length > 0 && (
          <span className="text-red-400">
            {" "}{data.negativeContributors.length} showed ROI regression.
          </span>
        )}
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Q1 Total ROI" value={formatDollars(data.totalQ1ROI)} detail="across all initiatives" />
        <MetricCard label="Hours Saved" value={data.totalHoursSaved.toLocaleString()} detail="Q1 2026 total" />
        <MetricCard label="Patient Impact" value={`${data.totalPatientsImpacted}`} detail="initiatives with positive outcomes" />
        <MetricCard label="Avg Outcomes Delta" value={`${(data.averageOutcomesDelta * 100).toFixed(1)}%`} detail="patient outcomes improvement" />
      </div>

      {/* Value by Initiative */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Q1 2026 Value by Initiative
        </h3>
        <ResponsiveContainer width="100%" height={Math.max(300, chartData.length * 28)}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
            <XAxis
              type="number"
              tick={{ fill: chart.tick, fontSize: 12 }}
              axisLine={{ stroke: chart.axis }}
              tickLine={false}
              tickFormatter={(v: number) => formatDollars(v)}
            />
            <YAxis type="category" dataKey="name" width={220} tick={{ fill: chart.tickLabel, fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip content={<ValueTooltip />} cursor={{ fill: "rgba(148, 163, 184, 0.08)" }} />
            <Bar
              dataKey="q1Roi"
              radius={[0, 4, 4, 0]}
              barSize={20}
              cursor={onInitiativeClick ? "pointer" : undefined}
              onClick={(_data: unknown, index: number) => {
                if (onInitiativeClick && chartData[index]) onInitiativeClick(chartData[index].id);
              }}
            >
              {chartData.map((entry) => (
                <Cell key={entry.fullName} fill={entry.q1Roi >= 0 ? (statusColors[entry.status] || "#3b82f6") : "#ef4444"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Top Contributors */}
      {data.topContributors.length > 0 && (
        <CalloutBox type="positive" title="Top Q1 Contributors">
          <div className="space-y-2">
            {data.topContributors.map((i) => (
              <div key={i.id} className="flex items-baseline justify-between">
                <button onClick={() => onInitiativeClick?.(i.id)} className="text-sm text-gray-300 hover:text-blue-300 transition-colors text-left">
                  {i.name}
                </button>
                <span className="text-sm font-medium text-green-400">
                  +{formatDollars(i.q1RoiDelta)}
                  <span className="text-gray-500 ml-2">({i.hoursSaved.toLocaleString()} hrs)</span>
                </span>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Negative Contributors */}
      {data.negativeContributors.length > 0 && (
        <CalloutBox type="critical" title="ROI Regression This Quarter">
          <div className="space-y-4">
            {data.negativeContributors.map((i) => (
              <div key={i.id}>
                <button onClick={() => onInitiativeClick?.(i.id)} className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left">
                  {i.name}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  Q1 ROI: {formatDollars(i.q1RoiDelta)}. Adoption: {(i.adoptionRate * 100).toFixed(0)}%.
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
          <p>
            The portfolio generated {formatDollars(data.totalQ1ROI)} in Q1 2026 value and saved{" "}
            {data.totalHoursSaved.toLocaleString()} hours. The top contributors should be
            recognized and considered for additional investment.
          </p>
          {data.negativeContributors.length > 0 && (
            <p>
              <strong className="text-red-400">Investigate regression:</strong>{" "}
              {data.negativeContributors.map((i) => i.name).join(", ")} showed
              declining ROI this quarter. Determine whether this is a temporary
              dip or a structural problem requiring intervention.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
