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
import { analyzeQ051 } from "@/lib/reports/q051";
import { formatPercent, MetricCard, CalloutBox, useChartColors } from "./shared";

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q051Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ051(), []);
  const chart = useChartColors();

  const chartData = data.patientFacing.map((i) => ({
    id: i.id,
    name: i.name.length > 30 ? i.name.slice(0, 28) + "..." : i.name,
    fullName: i.name,
    delta: i.patientOutcomesDelta * 100,
    patients: i.patientsImpacted,
  }));

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.improving.length} of {data.patientFacing.length} patient-facing
        initiatives showing measurable improvements.{" "}
        {data.totalPatientsImpacted > 0 && (
          <span className="text-green-400">
            {data.totalPatientsImpacted.toLocaleString()} patients impacted annually
            by improving initiatives.
          </span>
        )}{" "}
        {data.declining.length > 0 && (
          <span className="text-red-400">
            {data.declining.length} showing declining outcomes.
          </span>
        )}
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Patient-Facing" value={`${data.patientFacing.length}`} detail="initiatives" />
        <MetricCard label="Improving" value={`${data.improving.length}`} detail="positive outcomes delta" />
        <MetricCard label="Patients Impacted" value={data.totalPatientsImpacted.toLocaleString()} detail="annually" />
        <MetricCard label="Avg Improvement" value={`${(data.averageOutcomesDelta * 100).toFixed(1)}%`} detail="outcomes delta" />
      </div>

      {/* Outcomes Chart */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Patient Outcomes Delta by Initiative
        </h3>
        <ResponsiveContainer width="100%" height={Math.max(300, chartData.length * 30)}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
            <XAxis
              type="number"
              tick={{ fill: chart.tick, fontSize: 12 }}
              axisLine={{ stroke: chart.axis }}
              tickLine={false}
              tickFormatter={(v: number) => `${v.toFixed(1)}%`}
            />
            <YAxis type="category" dataKey="name" width={220} tick={{ fill: chart.tickLabel, fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
                    <p className="text-sm font-medium text-gray-200 mb-1">{d.fullName}</p>
                    <p className="text-xs text-gray-400">Outcomes delta: {d.delta.toFixed(1)}%</p>
                    <p className="text-xs text-gray-400">{d.patients.toLocaleString()} patients/year</p>
                  </div>
                );
              }}
              cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
            />
            <Bar
              dataKey="delta"
              radius={[0, 4, 4, 0]}
              barSize={20}
              cursor={onInitiativeClick ? "pointer" : undefined}
              onClick={(_data: unknown, index: number) => {
                if (onInitiativeClick && chartData[index]) onInitiativeClick(chartData[index].id);
              }}
            >
              {chartData.map((entry) => (
                <Cell key={entry.fullName} fill={entry.delta >= 0 ? "#22c55e" : "#ef4444"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Biggest Wins */}
      {data.biggestWins.length > 0 && (
        <CalloutBox type="positive" title="Biggest Patient Impact Wins">
          <div className="space-y-2">
            {data.biggestWins.map((i) => (
              <div key={i.id} className="flex items-baseline justify-between">
                <button onClick={() => onInitiativeClick?.(i.id)} className="text-sm text-gray-300 hover:text-blue-300 transition-colors text-left">
                  {i.name}
                </button>
                <span className="text-sm font-medium text-green-400">
                  +{(i.patientOutcomesDelta * 100).toFixed(1)}%
                  <span className="text-gray-500 ml-2">({i.patientsImpacted.toLocaleString()} patients)</span>
                </span>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Declining */}
      {data.declining.length > 0 && (
        <CalloutBox type="critical" title="Declining Patient Outcomes">
          <div className="space-y-4">
            {data.declining.map((i) => (
              <div key={i.id}>
                <button onClick={() => onInitiativeClick?.(i.id)} className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left">
                  {i.name}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  Outcomes delta: {(i.patientOutcomesDelta * 100).toFixed(1)}%.
                  {i.patientsImpacted.toLocaleString()} patients affected.
                  Adoption: {formatPercent(i.adoptionRate)}.
                  3-month trend: {i.patientOutcomesTrend.map((v) => `${(v * 100).toFixed(1)}%`).join(" → ")}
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
            {data.improving.length} patient-facing initiatives are delivering measurable
            improvements. Highlight these in patient experience reporting and
            board presentations.
          </p>
          {data.declining.length > 0 && (
            <p>
              <strong className="text-red-400">Investigate immediately:</strong>{" "}
              {data.declining.map((i) => i.name).join(", ")}{" "}
              {data.declining.length === 1 ? "is" : "are"} showing declining
              patient outcomes. Any AI tool that worsens patient experience
              should be reviewed for safety and effectiveness within 14 days.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
