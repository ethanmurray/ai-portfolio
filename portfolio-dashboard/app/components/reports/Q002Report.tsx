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
import { analyzeQ002 } from "@/lib/reports/q002";
import {
  formatDollars,
  formatPercent,
  MetricCard,
  CalloutBox,
  StatusBadge,
  useChartColors,
} from "./shared";

function ScatterTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: { name: string; months: number; adoption: number; roi: number; status: string } }[];
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
      <p className="text-sm font-medium text-gray-200 mb-1">{d.name}</p>
      <p className="text-xs text-gray-400">{d.months} months in pilot</p>
      <p className="text-xs text-gray-400">
        Adoption: {(d.adoption * 100).toFixed(0)}%
      </p>
      <p className="text-xs text-gray-400">ROI: {formatDollars(d.roi)}</p>
    </div>
  );
}

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q002Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ002(), []);
  const chart = useChartColors();

  const chartData = data.pilots.map((p) => ({
    id: p.id,
    name: p.name,
    months: p.monthsInPilot,
    adoption: p.adoptionRate,
    roi: p.roiCumulative,
    status: p.status,
  }));

  const statusColor = (status: string) =>
    status === "stuck" ? "#ef4444" : status === "advancing" ? "#22c55e" : "#f59e0b";

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.pilots.length} initiatives in pilot or stalled status.{" "}
        {data.stuckPilots.length > 0 && (
          <span className="text-red-400">
            {data.stuckPilots.length} stuck in pilot purgatory (&gt;6 months, low adoption or negative ROI).
          </span>
        )}{" "}
        {data.advancingPilots.length > 0 && (
          <span className="text-green-400">
            {data.advancingPilots.length} advancing toward production.
          </span>
        )}
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Total Pilots" value={`${data.pilots.length}`} detail="pilot + stalled" />
        <MetricCard label="Stuck" value={`${data.stuckPilots.length}`} detail=">6 months, underperforming" />
        <MetricCard label="Advancing" value={`${data.advancingPilots.length}`} detail="on track for production" />
        <MetricCard label="Avg Time in Pilot" value={`${Math.round(data.averageMonthsInPilot)}mo`} detail="across all pilots" />
      </div>

      {/* Scatter Plot: Adoption vs Months in Pilot */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Adoption vs. Time in Pilot
        </h3>
        <p className="text-xs text-gray-500 mb-5">
          Each dot is a pilot initiative — red = stuck, green = advancing, amber = early
        </p>
        <ResponsiveContainer width="100%" height={350}>
          <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 10 }}>
            <XAxis
              type="number"
              dataKey="months"
              name="Months"
              tick={{ fill: chart.tick, fontSize: 12 }}
              axisLine={{ stroke: chart.axis }}
              tickLine={false}
              label={{ value: "Months in Pilot", position: "insideBottom", offset: -5, style: { fill: chart.labelFill, fontSize: 11 } }}
            />
            <YAxis
              type="number"
              dataKey="adoption"
              name="Adoption"
              tick={{ fill: chart.tick, fontSize: 12 }}
              axisLine={{ stroke: chart.axis }}
              tickLine={false}
              tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`}
              label={{ value: "Adoption Rate", angle: -90, position: "insideLeft", style: { fill: chart.labelFill, fontSize: 11 } }}
            />
            <Tooltip content={<ScatterTooltip />} />
            <ReferenceLine x={6} stroke="#ef4444" strokeDasharray="4 4" label={{ value: "6mo", position: "top", style: { fill: "#ef4444", fontSize: 10 } }} />
            <ReferenceLine y={0.4} stroke="#f59e0b" strokeDasharray="4 4" />
            <Scatter
              data={chartData}
              cursor={onInitiativeClick ? "pointer" : undefined}
              onClick={(point: { id?: string }) => {
                if (onInitiativeClick && point?.id) onInitiativeClick(point.id);
              }}
            >
              {chartData.map((entry) => (
                <Cell key={entry.id} fill={statusColor(entry.status)} r={8} />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </div>

      {/* Stuck Pilots */}
      {data.stuckPilots.length > 0 && (
        <CalloutBox type="critical" title="Stuck in Pilot Purgatory">
          <div className="space-y-4">
            {data.stuckPilots.map((p) => (
              <div key={p.id}>
                <button
                  onClick={() => onInitiativeClick?.(p.id)}
                  className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left"
                >
                  {p.name}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  {p.monthsInPilot} months in pilot. Adoption: {formatPercent(p.adoptionRate)}.
                  ROI: {formatDollars(p.roiCumulative)} on {formatDollars(p.budgetSpent)} spent.
                  Satisfaction: {p.userSatisfaction.toFixed(1)}/5.
                  <span className="text-red-400 ml-1">Needs go/no-go decision.</span>
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Advancing Pilots */}
      {data.advancingPilots.length > 0 && (
        <CalloutBox type="positive" title="Advancing Toward Production">
          <div className="space-y-4">
            {data.advancingPilots.map((p) => (
              <div key={p.id}>
                <button
                  onClick={() => onInitiativeClick?.(p.id)}
                  className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left"
                >
                  {p.name}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  {p.monthsInPilot} months in pilot. Adoption: {formatPercent(p.adoptionRate)}.
                  ROI: {formatDollars(p.roiCumulative)}. Trend: {p.adoptionTrend}.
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
            All Pilots — Sorted by Time in Pilot
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Initiative</th>
                <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Assessment</th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Months</th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Adoption</th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">ROI</th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Spent</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {[...data.pilots].sort((a, b) => b.monthsInPilot - a.monthsInPilot).map((p) => (
                <tr key={p.id} className={`hover:bg-slate-700/20 transition-colors ${p.status === "stuck" ? "bg-red-500/5" : ""}`}>
                  <td className="px-5 py-3 max-w-[240px]">
                    <button onClick={() => onInitiativeClick?.(p.id)} className="truncate text-gray-300 hover:text-blue-300 transition-colors text-left block max-w-full">
                      {p.name}
                    </button>
                    <div className="text-xs text-gray-600">{p.department}</div>
                  </td>
                  <td className="px-3 py-3">
                    <StatusBadge
                      status={p.status}
                      map={{
                        stuck: "bg-red-500/15 text-red-400",
                        advancing: "bg-green-500/15 text-green-400",
                        early: "bg-amber-500/15 text-amber-400",
                      }}
                    />
                  </td>
                  <td className="px-3 py-3 text-right text-gray-400 tabular-nums">{p.monthsInPilot}</td>
                  <td className="px-3 py-3 text-right text-gray-400 tabular-nums">{formatPercent(p.adoptionRate)}</td>
                  <td className={`px-3 py-3 text-right tabular-nums font-medium ${p.roiCumulative < 0 ? "text-red-400" : "text-gray-200"}`}>
                    {formatDollars(p.roiCumulative)}
                  </td>
                  <td className="px-3 py-3 text-right text-gray-400 tabular-nums">{formatDollars(p.budgetSpent)}</td>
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
          {data.stuckPilots.length > 0 && (
            <p>
              <strong className="text-red-400">Go/no-go decisions needed:</strong>{" "}
              {data.stuckPilots.map((p) => p.name).join(", ")}{" "}
              {data.stuckPilots.length === 1 ? "has" : "have"} been in pilot
              beyond 6 months without clear traction. Each should receive a
              formal assessment within 30 days with concrete criteria for
              advancement or sunset.
            </p>
          )}
          {data.advancingPilots.length > 0 && (
            <p>
              <strong className="text-green-400">Ready to advance:</strong>{" "}
              {data.advancingPilots.map((p) => p.name).join(", ")}{" "}
              {data.advancingPilots.length === 1 ? "is showing" : "are showing"}{" "}
              strong pilot results and should be evaluated for scaling or
              production deployment.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
