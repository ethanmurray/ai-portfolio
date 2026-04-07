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
import { analyzeQ029 } from "@/lib/reports/q029";
import { MetricCard, CalloutBox, useChartColors } from "./shared";

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q029Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ029(), []);
  const chart = useChartColors();

  const chartData = data.byInitiative.slice(0, 15).map((i) => ({
    id: i.initiativeId,
    name: i.initiativeName.length > 25 ? i.initiativeName.slice(0, 23) + "..." : i.initiativeName,
    fullName: i.initiativeName,
    score: Math.round(i.concentrationScore),
    risks: i.riskCount,
    patients: i.patientsImpacted,
    highCritical: i.highCriticalCount,
  }));

  const typeChartData = data.byRiskType.map((t) => ({
    type: t.riskType.replace(/_/g, " "),
    count: t.count,
    patients: t.totalPatientsExposed,
  }));

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.totalRisks} risks across {data.byInitiative.length} initiatives.{" "}
        {data.totalPatientsExposed > 0 && (
          <span className="text-amber-400">
            {data.totalPatientsExposed.toLocaleString()} patients in zones with
            high/critical risks.
          </span>
        )}
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Total Risks" value={`${data.totalRisks}`} />
        <MetricCard label="Risk Types" value={`${data.byRiskType.length}`} />
        <MetricCard label="Highest Concentration" value={data.highestConcentration[0]?.initiativeName?.split(" ").slice(0, 3).join(" ") ?? "N/A"} detail={`score: ${Math.round(data.highestConcentration[0]?.concentrationScore ?? 0)}`} />
        <MetricCard label="Patients Exposed" value={data.totalPatientsExposed.toLocaleString()} detail="in high/critical risk zones" />
      </div>

      {/* Concentration by Initiative */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Risk Concentration by Initiative
        </h3>
        <p className="text-xs text-gray-500 mb-5">
          Score = severity weight x log(patient volume) — higher concentration = more risk exposure
        </p>
        <ResponsiveContainer width="100%" height={Math.max(300, chartData.length * 32)}>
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
                    <p className="text-xs text-gray-400">Concentration: {d.score}</p>
                    <p className="text-xs text-gray-400">{d.risks} risks ({d.highCritical} high/critical)</p>
                    <p className="text-xs text-gray-400">{d.patients.toLocaleString()} patients/year</p>
                  </div>
                );
              }}
              cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
            />
            <Bar
              dataKey="score"
              radius={[0, 4, 4, 0]}
              barSize={20}
              cursor={onInitiativeClick ? "pointer" : undefined}
              onClick={(_data: unknown, index: number) => {
                if (onInitiativeClick && chartData[index]) onInitiativeClick(chartData[index].id);
              }}
            >
              {chartData.map((entry) => (
                <Cell key={entry.fullName} fill={entry.highCritical > 0 ? "#ef4444" : "#f59e0b"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* By Risk Type */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Risk Distribution by Type
        </h3>
        <ResponsiveContainer width="100%" height={Math.max(200, typeChartData.length * 40)}>
          <BarChart data={typeChartData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
            <XAxis type="number" tick={{ fill: chart.tick, fontSize: 12 }} axisLine={{ stroke: chart.axis }} tickLine={false} />
            <YAxis type="category" dataKey="type" width={140} tick={{ fill: chart.tickLabel, fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
                    <p className="text-sm font-medium text-gray-200 mb-1 capitalize">{d.type}</p>
                    <p className="text-xs text-gray-400">{d.count} instances</p>
                    <p className="text-xs text-gray-400">{d.patients.toLocaleString()} patients exposed</p>
                  </div>
                );
              }}
              cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
            />
            <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={22} fill="#3b82f6" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Highest Concentration Areas */}
      {data.highestConcentration.length > 0 && (
        <CalloutBox type="warning" title="Highest Risk Concentration">
          <div className="space-y-3">
            {data.highestConcentration.map((i) => (
              <div key={i.initiativeId}>
                <button
                  onClick={() => onInitiativeClick?.(i.initiativeId)}
                  className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left"
                >
                  {i.initiativeName}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  {i.riskCount} risks ({i.highCriticalCount} high/critical) | Types: {i.riskTypes.join(", ")} |{" "}
                  {i.patientsImpacted.toLocaleString()} patients/year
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
            Risk is most concentrated in initiatives with large patient populations
            and multiple risk factors. Focus mitigation efforts on the top
            concentration areas to maximize patient safety impact per resource spent.
          </p>
          <p>
            Consider implementing a risk-weighted prioritization framework that
            accounts for both severity and patient volume when allocating safety
            review resources.
          </p>
        </div>
      </div>
    </div>
  );
}
