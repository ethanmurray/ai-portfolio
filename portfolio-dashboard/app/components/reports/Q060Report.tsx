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
import { analyzeQ060 } from "@/lib/reports/q060";
import { formatDollars, MetricCard, CalloutBox, useChartColors } from "./shared";

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q060Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ060(), []);
  const chart = useChartColors();

  const chartData = data.vendors.map((v) => ({
    vendor: v.vendor.length > 30 ? v.vendor.slice(0, 28) + "..." : v.vendor,
    fullVendor: v.vendor,
    spend: v.totalBudgetSpent,
    count: v.initiativeCount,
    risk: v.concentrationRisk,
    departments: v.departments.length,
  }));

  const riskColor = (risk: string) =>
    risk === "high" ? "#ef4444" : risk === "medium" ? "#f59e0b" : "#3b82f6";

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.totalVendors} vendors in the AI portfolio.{" "}
        {data.highConcentration.length > 0 ? (
          <span className="text-amber-400">
            {data.highConcentration.length} vendor{data.highConcentration.length === 1 ? "" : "s"} with
            high concentration risk.{" "}
          </span>
        ) : (
          <span className="text-green-400">
            No single-vendor concentration risk detected.{" "}
          </span>
        )}
        Top vendor represents {(data.topVendorShare * 100).toFixed(0)}% of total spend.
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Total Vendors" value={`${data.totalVendors}`} />
        <MetricCard label="High Concentration" value={`${data.highConcentration.length}`} detail="vendors with outsized exposure" />
        <MetricCard label="Total Spend" value={formatDollars(data.totalSpend)} />
        <MetricCard label="Top Vendor Share" value={`${(data.topVendorShare * 100).toFixed(0)}%`} detail={data.vendors[0]?.vendor.split(" ")[0] ?? ""} />
      </div>

      {/* Vendor Spend Chart */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Budget Exposure by Vendor
        </h3>
        <p className="text-xs text-gray-500 mb-5">
          Red = high concentration risk, amber = medium, blue = low
        </p>
        <ResponsiveContainer width="100%" height={Math.max(300, chartData.length * 35)}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
            <XAxis
              type="number"
              tick={{ fill: chart.tick, fontSize: 12 }}
              axisLine={{ stroke: chart.axis }}
              tickLine={false}
              tickFormatter={(v: number) => formatDollars(v)}
            />
            <YAxis type="category" dataKey="vendor" width={220} tick={{ fill: chart.tickLabel, fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
                    <p className="text-sm font-medium text-gray-200 mb-1">{d.fullVendor}</p>
                    <p className="text-xs text-gray-400">Spend: {formatDollars(d.spend)}</p>
                    <p className="text-xs text-gray-400">{d.count} initiatives</p>
                    <p className="text-xs text-gray-400">{d.departments} departments</p>
                    <p className="text-xs text-gray-400">Concentration: {d.risk}</p>
                  </div>
                );
              }}
              cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
            />
            <Bar dataKey="spend" radius={[0, 4, 4, 0]} barSize={22}>
              {chartData.map((entry) => (
                <Cell key={entry.fullVendor} fill={riskColor(entry.risk)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex gap-5 mt-4">
          {[
            { label: "High risk", color: "#ef4444" },
            { label: "Medium risk", color: "#f59e0b" },
            { label: "Low risk", color: "#3b82f6" },
          ].map((l) => (
            <div key={l.label} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: l.color }} />
              <span className="text-xs text-gray-500">{l.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* High Concentration Details */}
      {data.highConcentration.length > 0 && (
        <CalloutBox type="warning" title="High Concentration Vendors">
          <div className="space-y-4">
            {data.highConcentration.map((v) => (
              <div key={v.vendor}>
                <p className="text-sm font-medium text-gray-200">{v.vendor}</p>
                <p className="text-sm text-gray-400 mt-1">
                  {v.initiativeCount} initiatives | {formatDollars(v.totalBudgetSpent)} spent |{" "}
                  {v.departments.length} departments
                </p>
                <div className="mt-2 space-y-1">
                  {v.initiatives.map((i) => (
                    <button
                      key={i.id}
                      onClick={() => onInitiativeClick?.(i.id)}
                      className="block text-xs text-gray-400 hover:text-blue-300 transition-colors text-left"
                    >
                      {i.name} ({i.status})
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Vendor Table */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg overflow-hidden">
        <div className="p-5 pb-3">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest">
            Full Vendor Breakdown
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Vendor</th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Initiatives</th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Spend</th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Allocated</th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Depts</th>
                <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Risk</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {data.vendors.map((v) => (
                <tr key={v.vendor} className="hover:bg-slate-700/20 transition-colors">
                  <td className="px-5 py-3 text-gray-300">{v.vendor}</td>
                  <td className="px-3 py-3 text-right text-gray-400 tabular-nums">{v.initiativeCount}</td>
                  <td className="px-3 py-3 text-right text-gray-400 tabular-nums">{formatDollars(v.totalBudgetSpent)}</td>
                  <td className="px-3 py-3 text-right text-gray-400 tabular-nums">{formatDollars(v.totalBudgetAllocated)}</td>
                  <td className="px-3 py-3 text-right text-gray-400 tabular-nums">{v.departments.length}</td>
                  <td className="px-3 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded capitalize ${
                      v.concentrationRisk === "high" ? "bg-red-500/15 text-red-400" :
                      v.concentrationRisk === "medium" ? "bg-amber-500/15 text-amber-400" :
                      "bg-green-500/15 text-green-400"
                    }`}>
                      {v.concentrationRisk}
                    </span>
                  </td>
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
          {data.highConcentration.length > 0 ? (
            <p>
              <strong className="text-amber-400">Mitigate vendor concentration:</strong>{" "}
              {data.highConcentration.map((v) => v.vendor).join(", ")}{" "}
              {data.highConcentration.length === 1 ? "represents" : "represent"} outsized
              exposure. Develop contingency plans including contract exit clauses,
              data portability requirements, and alternative vendor evaluations for
              critical use cases.
            </p>
          ) : (
            <p>
              Vendor diversification is healthy. Continue the current multi-vendor
              strategy to reduce single-point-of-failure risk.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
