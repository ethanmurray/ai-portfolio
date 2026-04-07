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
import { analyzeQ001 } from "@/lib/reports/q001";
import type { InitiativeMetrics } from "@/lib/reports/types";
import {
  formatDollars,
  formatPercent,
  TrendIcon,
  statusColors,
  statusBadgeStyles,
  MetricCard,
  CalloutBox,
  useChartColors,
} from "./shared";

function ChartTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: { name: string; efficiency: number; roi: number; spent: number; status: string } }[];
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
      <p className="text-sm font-medium text-gray-200 mb-1">{d.name}</p>
      <p className="text-xs text-gray-400">
        Efficiency: {d.efficiency.toFixed(1)}x
      </p>
      <p className="text-xs text-gray-400">
        ROI: {formatDollars(d.roi)} on {formatDollars(d.spent)} spent
      </p>
    </div>
  );
}

interface Q001ReportProps {
  onInitiativeClick?: (initiativeId: string) => void;
}

export default function Q001Report({ onInitiativeClick }: Q001ReportProps) {
  const data = useMemo(() => analyzeQ001(), []);
  const chart = useChartColors();

  const chartData = data.initiatives
    .filter((i) => i.efficiency > 0)
    .map((i) => ({
      id: i.id,
      name: i.name.length > 30 ? i.name.slice(0, 28) + "..." : i.name,
      fullName: i.name,
      efficiency: i.efficiency,
      roi: i.roiCumulative,
      spent: i.budgetSpent,
      status: i.status,
    }));

  const { portfolioTotals: totals } = data;

  return (
    <div className="space-y-8">
      {/* Headline */}
      <div>
        <p className="text-lg text-gray-300 leading-relaxed">
          {data.initiatives.filter((i) => i.roiCumulative > 0 && i.efficiency >= 1).length} of{" "}
          {totals.initiativeCount} initiatives delivering positive ROI.{" "}
          {data.underperformers.length > 0 && (
            <span className="text-red-400">
              {data.underperformers.length} {data.underperformers.length === 1 ? "initiative" : "initiatives"} underperforming.
            </span>
          )}{" "}
          {data.watchList.length > 0 && (
            <span className="text-amber-400">
              {data.watchList.length} on the watch list.
            </span>
          )}
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-4 gap-4">
        <MetricCard
          label="Total Invested"
          value={formatDollars(totals.totalSpent)}
          detail={`of ${formatDollars(totals.totalAllocated)} allocated`}
        />
        <MetricCard
          label="Cumulative ROI"
          value={formatDollars(totals.totalROI)}
          detail={`${totals.efficiency.toFixed(1)}x return`}
        />
        <MetricCard
          label="Q1 2026 Value Created"
          value={formatDollars(totals.q1ValueCreated)}
          detail="this quarter"
        />
        <MetricCard
          label="Initiatives"
          value={`${totals.initiativeCount}`}
          detail={`${data.initiatives.filter((i) => i.status === "production").length} in production`}
        />
      </div>

      {/* ROI Efficiency Chart */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          ROI Efficiency by Initiative
        </h3>
        <p className="text-xs text-gray-500 mb-5">
          Cumulative ROI / Budget Spent — higher is better
        </p>
        <ResponsiveContainer width="100%" height={380}>
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 0, right: 24, bottom: 0, left: 8 }}
          >
            <XAxis
              type="number"
              tick={{ fill: chart.tick, fontSize: 12 }}
              axisLine={{ stroke: chart.axis }}
              tickLine={false}
              tickFormatter={(v: number) => `${v.toFixed(0)}x`}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={220}
              tick={{ fill: chart.tickLabel, fontSize: 12 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip content={<ChartTooltip />} cursor={{ fill: chart.cursor }} />
            <Bar
              dataKey="efficiency"
              radius={[0, 4, 4, 0]}
              barSize={20}
              cursor={onInitiativeClick ? "pointer" : undefined}
              onClick={(_data: unknown, index: number) => {
                if (onInitiativeClick && chartData[index]) {
                  onInitiativeClick(chartData[index].id);
                }
              }}
            >
              {chartData.map((entry) => (
                <Cell
                  key={entry.fullName}
                  fill={statusColors[entry.status] || "#6b7280"}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex gap-5 mt-4">
          {Object.entries(statusColors).map(([status, color]) => (
            <div key={status} className="flex items-center gap-1.5">
              <div
                className="w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: color }}
              />
              <span className="text-xs text-gray-500 capitalize">{status}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Top Performers */}
      {data.topPerformers.length > 0 && (
        <CalloutBox type="positive" title="Top Performers">
          <div className="space-y-2">
            {data.topPerformers.slice(0, 5).map((i) => (
              <div key={i.id} className="flex items-baseline justify-between">
                <button
                  onClick={() => onInitiativeClick?.(i.id)}
                  className="text-sm text-gray-300 hover:text-blue-300 transition-colors text-left"
                >
                  {i.name}
                </button>
                <span className="text-sm font-medium text-green-400">
                  {i.efficiency.toFixed(1)}x return
                  <span className="text-gray-500 ml-2">
                    ({formatDollars(i.roiCumulative)} on{" "}
                    {formatDollars(i.budgetSpent)})
                  </span>
                </span>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Full Initiative Table */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg overflow-hidden">
        <div className="p-5 pb-3">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest">
            All Initiatives — Ranked by Efficiency
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Initiative
                </th>
                <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Spent
                </th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Cumulative ROI
                </th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Efficiency
                </th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Q1 Delta
                </th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Adoption
                </th>
                <th className="text-center px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Trend
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {data.initiatives.map((i: InitiativeMetrics) => (
                <tr
                  key={i.id}
                  className={`hover:bg-slate-700/20 transition-colors ${
                    i.roiCumulative < 0 ? "bg-red-500/5" : ""
                  }`}
                >
                  <td className="px-5 py-3 max-w-[260px]">
                    <button
                      onClick={() => onInitiativeClick?.(i.id)}
                      className="truncate text-gray-300 hover:text-blue-300 transition-colors text-left block max-w-full"
                    >
                      {i.name}
                    </button>
                    <div className="text-xs text-gray-600">{i.department}</div>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className={`inline-block px-2 py-0.5 rounded text-xs font-medium capitalize ${statusBadgeStyles[i.status] || "bg-gray-500/15 text-gray-400"}`}
                    >
                      {i.status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right text-gray-400 tabular-nums">
                    {formatDollars(i.budgetSpent)}
                  </td>
                  <td
                    className={`px-3 py-3 text-right tabular-nums font-medium ${
                      i.roiCumulative < 0 ? "text-red-400" : "text-gray-200"
                    }`}
                  >
                    {formatDollars(i.roiCumulative)}
                  </td>
                  <td
                    className={`px-3 py-3 text-right tabular-nums font-medium ${
                      i.efficiency < 0
                        ? "text-red-400"
                        : i.efficiency >= 3
                          ? "text-green-400"
                          : "text-gray-300"
                    }`}
                  >
                    {i.efficiency < 0
                      ? "negative"
                      : `${i.efficiency.toFixed(1)}x`}
                  </td>
                  <td
                    className={`px-3 py-3 text-right tabular-nums ${
                      i.q1Delta < 0 ? "text-red-400" : "text-gray-400"
                    }`}
                  >
                    {i.q1Delta >= 0 ? "+" : ""}
                    {formatDollars(i.q1Delta)}
                  </td>
                  <td className="px-3 py-3 text-right text-gray-400 tabular-nums">
                    {formatPercent(i.adoptionRate)}
                  </td>
                  <td className="px-3 py-3 text-center">
                    <TrendIcon trend={i.adoptionTrend} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Underperformers Callout */}
      {data.underperformers.length > 0 && (
        <CalloutBox type="critical" title="Burning Cash">
          <div className="space-y-4">
            {data.underperformers.map((i) => (
              <div key={i.id}>
                <button
                  onClick={() => onInitiativeClick?.(i.id)}
                  className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left"
                >
                  {i.name}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  {formatDollars(i.budgetSpent)} spent with{" "}
                  {i.roiCumulative < 0
                    ? `${formatDollars(i.roiCumulative)} cumulative loss`
                    : `only ${formatDollars(i.roiCumulative)} ROI`}
                  . Status: <span className="text-red-400">{i.status}</span>.
                  Adoption: {formatPercent(i.adoptionRate)}. User satisfaction:{" "}
                  {i.userSatisfaction.toFixed(1)}/5.
                  {i.hasCriticalRisk && (
                    <span className="text-red-400 ml-1">
                      Critical risk flagged.
                    </span>
                  )}
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Watch List Callout */}
      {data.watchList.length > 0 && (
        <CalloutBox type="warning" title="Watch List">
          <div className="space-y-4">
            {data.watchList.map((i) => (
              <div key={i.id}>
                <button
                  onClick={() => onInitiativeClick?.(i.id)}
                  className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left"
                >
                  {i.name}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  {i.adoptionTrend === "down" && "Adoption declining. "}
                  {i.q1Delta < 0 && "ROI regressed this quarter. "}
                  {i.hasCriticalRisk && "Critical risk flagged. "}
                  Currently at {formatPercent(i.adoptionRate)} adoption,{" "}
                  {formatDollars(i.roiCumulative)} cumulative ROI.
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Recommendation Narrative */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-blue-400 uppercase tracking-widest mb-4">
          Recommendation
        </h3>
        <div className="text-[17px] leading-relaxed text-gray-200 space-y-4">
          <p>
            The portfolio is broadly healthy — the majority of initiatives are
            generating meaningful ROI and the aggregate {totals.efficiency.toFixed(1)}x
            return on {formatDollars(totals.totalSpent)} invested represents
            strong value creation. The top performers are delivering outsized
            returns relative to their budgets and should be considered for
            additional investment.
          </p>
          {data.underperformers.length > 0 && (
            <p>
              <strong className="text-red-400">Immediate action required:</strong>{" "}
              {data.underperformers.map((i) => i.name).join(", ")}{" "}
              {data.underperformers.length === 1 ? "is" : "are"} consuming budget
              without delivering value. A formal go/no-go decision should be made
              this quarter — either restructure with a clear 90-day milestone plan,
              or sunset and reallocate the budget to higher-performing initiatives.
            </p>
          )}
          {data.watchList.length > 0 && (
            <p>
              <strong className="text-amber-400">Monitor closely:</strong>{" "}
              {data.watchList.map((i) => i.name).join(", ")}{" "}
              {data.watchList.length === 1 ? "shows" : "show"} early signs of
              trouble. These don&apos;t require immediate intervention but should
              be reviewed at the next portfolio check-in with clear criteria for
              escalation.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
