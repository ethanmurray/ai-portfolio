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
import { analyzeQ039 } from "@/lib/reports/q039";
import {
  formatPercent,
  TrendIcon,
  MetricCard,
  CalloutBox,
  StatusBadge,
  statusBadgeStyles,
  useChartColors,
} from "./shared";

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q039Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ039(), []);
  const chart = useChartColors();

  const chartData = data.initiatives.map((i) => ({
    id: i.id,
    name: i.name.length > 30 ? i.name.slice(0, 28) + "..." : i.name,
    fullName: i.name,
    adoption: i.adoptionRate,
    trend: i.adoptionTrend,
    status: i.status,
  }));

  const trendColor = (trend: string) =>
    trend === "up" ? "#22c55e" : trend === "down" ? "#ef4444" : "#6b7280";

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        Average adoption: {formatPercent(data.averageAdoption)}.{" "}
        <span className="text-green-400">{data.growing.length} growing</span>,{" "}
        <span className="text-gray-400">{data.flat.length} flat</span>,{" "}
        <span className="text-red-400">{data.declining.length} declining</span>.{" "}
        {data.highAdoption.length} initiatives above 70% adoption.
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Avg Adoption" value={formatPercent(data.averageAdoption)} />
        <MetricCard label="Growing" value={`${data.growing.length}`} detail="trend up" />
        <MetricCard label="Flat" value={`${data.flat.length}`} detail="no change" />
        <MetricCard label="Declining" value={`${data.declining.length}`} detail="trend down" />
      </div>

      {/* Adoption Bar Chart */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Adoption Rate by Initiative
        </h3>
        <p className="text-xs text-gray-500 mb-5">
          Color indicates adoption trend: green = growing, gray = flat, red = declining
        </p>
        <ResponsiveContainer width="100%" height={Math.max(350, chartData.length * 28)}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
            <XAxis
              type="number"
              domain={[0, 1]}
              tick={{ fill: chart.tick, fontSize: 12 }}
              axisLine={{ stroke: chart.axis }}
              tickLine={false}
              tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`}
            />
            <YAxis type="category" dataKey="name" width={220} tick={{ fill: chart.tickLabel, fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
                    <p className="text-sm font-medium text-gray-200 mb-1">{d.fullName}</p>
                    <p className="text-xs text-gray-400">Adoption: {(d.adoption * 100).toFixed(0)}%</p>
                    <p className="text-xs text-gray-400">Trend: {d.trend}</p>
                  </div>
                );
              }}
              cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
            />
            <Bar
              dataKey="adoption"
              radius={[0, 4, 4, 0]}
              barSize={20}
              cursor={onInitiativeClick ? "pointer" : undefined}
              onClick={(_data: unknown, index: number) => {
                if (onInitiativeClick && chartData[index]) onInitiativeClick(chartData[index].id);
              }}
            >
              {chartData.map((entry) => (
                <Cell key={entry.fullName} fill={trendColor(entry.trend)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Declining Adoption */}
      {data.declining.length > 0 && (
        <CalloutBox type="critical" title="Declining Adoption">
          <div className="space-y-4">
            {data.declining.map((i) => (
              <div key={i.id}>
                <button onClick={() => onInitiativeClick?.(i.id)} className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left">
                  {i.name}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  Adoption: {formatPercent(i.adoptionRate)} (declining). Satisfaction: {i.userSatisfaction.toFixed(1)}/5.
                  3-month trend: {i.threeMonthTrend.map((v) => `${(v * 100).toFixed(0)}%`).join(" → ")}
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Full Table */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg overflow-hidden">
        <div className="p-5 pb-3">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest">
            Full Adoption Breakdown
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Initiative</th>
                <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Adoption</th>
                <th className="text-center px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Trend</th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">3-Mo Trend</th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Satisfaction</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {data.initiatives.map((i) => (
                <tr key={i.id} className={`hover:bg-slate-700/20 transition-colors ${i.adoptionTrend === "down" ? "bg-red-500/5" : ""}`}>
                  <td className="px-5 py-3 max-w-[240px]">
                    <button onClick={() => onInitiativeClick?.(i.id)} className="truncate text-gray-300 hover:text-blue-300 transition-colors text-left block max-w-full">
                      {i.name}
                    </button>
                    <div className="text-xs text-gray-600">{i.department}</div>
                  </td>
                  <td className="px-3 py-3"><StatusBadge status={i.status} map={statusBadgeStyles} /></td>
                  <td className="px-3 py-3 text-right text-gray-300 tabular-nums font-medium">
                    {formatPercent(i.adoptionRate)}
                  </td>
                  <td className="px-3 py-3 text-center"><TrendIcon trend={i.adoptionTrend} /></td>
                  <td className="px-3 py-3 text-right text-xs text-gray-500 tabular-nums">
                    {i.threeMonthTrend.map((v) => `${(v * 100).toFixed(0)}%`).join(" → ")}
                  </td>
                  <td className="px-3 py-3 text-right text-gray-400 tabular-nums">{i.userSatisfaction.toFixed(1)}/5</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-blue-400 uppercase tracking-widest mb-4">
          Recommendation
        </h3>
        <div className="text-[17px] leading-relaxed text-gray-200 space-y-4">
          {data.declining.length > 0 && (
            <p>
              <strong className="text-red-400">Investigate declining adoption:</strong>{" "}
              {data.declining.map((i) => i.name).join(", ")}. Declining usage often
              signals workflow friction, training gaps, or diminishing perceived value.
              Interview end users to identify barriers.
            </p>
          )}
          {data.lowAdoption.filter((i) => i.adoptionTrend !== "up").length > 0 && (
            <p>
              <strong className="text-amber-400">Low adoption initiatives</strong>{" "}
              should be assessed for training needs, workflow integration, and
              whether the tool is solving a real problem for users.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
