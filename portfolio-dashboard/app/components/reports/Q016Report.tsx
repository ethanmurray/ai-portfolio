"use client";

import { useMemo } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { analyzeQ016 } from "@/lib/reports/q016";
import { formatDollars, MetricCard, CalloutBox, useChartColors } from "./shared";

function DualTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { dataKey: string; value: number; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
      <p className="text-sm font-medium text-gray-200 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.dataKey} className="text-xs" style={{ color: p.color }}>
          {p.dataKey === "cumulativeSpend" ? "Spend" : p.dataKey === "cumulativeROI" ? "ROI" : "Net"}: {formatDollars(p.value)}
        </p>
      ))}
    </div>
  );
}

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q016Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ016(), []);
  const chart = useChartColors();

  const netValue = data.latestROI - data.latestSpend;

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.spendGrowingFaster ? (
          <span className="text-amber-400">
            AI spend is growing faster than AI benefits.{" "}
          </span>
        ) : (
          <span className="text-green-400">
            AI benefits are outpacing spend.{" "}
          </span>
        )}
        Cumulative spend: {formatDollars(data.latestSpend)} vs. cumulative ROI:{" "}
        {formatDollars(data.latestROI)}. Net value trend: {data.netValueTrend}.
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Cumulative Spend" value={formatDollars(data.latestSpend)} />
        <MetricCard label="Cumulative ROI" value={formatDollars(data.latestROI)} />
        <MetricCard
          label="Net Value"
          value={formatDollars(netValue)}
          detail={netValue >= 0 ? "ROI exceeds spend" : "spend exceeds ROI"}
        />
        <MetricCard
          label="Value Trend"
          value={data.netValueTrend}
          detail={`Spend growth: ${(data.spendGrowthRate * 100).toFixed(1)}%/mo`}
        />
      </div>

      {/* Dual Line Chart */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Cumulative Spend vs. Cumulative ROI Over Time
        </h3>
        <ResponsiveContainer width="100%" height={380}>
          <LineChart data={data.timeSeries} margin={{ top: 10, right: 24, bottom: 10, left: 10 }}>
            <XAxis
              dataKey="month"
              tick={{ fill: chart.tick, fontSize: 11 }}
              axisLine={{ stroke: chart.axis }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: chart.tick, fontSize: 12 }}
              axisLine={{ stroke: chart.axis }}
              tickLine={false}
              tickFormatter={(v: number) => formatDollars(v)}
            />
            <Tooltip content={<DualTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: 12, color: chart.tick }}
              formatter={(value: string) =>
                value === "cumulativeSpend" ? "Cumulative Spend" : "Cumulative ROI"
              }
            />
            <Line
              type="monotone"
              dataKey="cumulativeSpend"
              stroke="#ef4444"
              strokeWidth={2}
              dot={false}
              name="cumulativeSpend"
            />
            <Line
              type="monotone"
              dataKey="cumulativeROI"
              stroke="#22c55e"
              strokeWidth={2}
              dot={false}
              name="cumulativeROI"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {data.spendGrowingFaster ? (
        <CalloutBox type="warning" title="Spend Growing Faster Than Benefits">
          <p className="text-sm text-gray-400">
            Monthly spend growth ({(data.spendGrowthRate * 100).toFixed(1)}%) is outpacing
            ROI growth ({(data.roiGrowthRate * 100).toFixed(1)}%). If this trend continues,
            the portfolio will become a net cost drain. Review underperforming initiatives
            for potential sunset and reallocate budgets.
          </p>
        </CalloutBox>
      ) : (
        <CalloutBox type="positive" title="Benefits Outpacing Spend">
          <p className="text-sm text-gray-400">
            The portfolio is generating ROI faster than it is consuming budget.
            ROI growth ({(data.roiGrowthRate * 100).toFixed(1)}%/mo) is healthy
            relative to spend growth ({(data.spendGrowthRate * 100).toFixed(1)}%/mo).
          </p>
        </CalloutBox>
      )}

      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-blue-400 uppercase tracking-widest mb-4">
          Recommendation
        </h3>
        <div className="text-[17px] leading-relaxed text-gray-200 space-y-4">
          <p>
            The current net value position is {formatDollars(netValue)}.{" "}
            {netValue >= 0
              ? "The portfolio is delivering more value than it costs, which supports continued investment."
              : "Spend is ahead of returns, which is expected for early-stage portfolios but should be monitored closely."}
          </p>
          <p>
            Track this metric monthly. If spend consistently outpaces benefits
            for more than two quarters, consider a portfolio rebalancing to
            shift investment toward proven performers.
          </p>
        </div>
      </div>
    </div>
  );
}
