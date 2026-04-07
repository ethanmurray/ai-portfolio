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
import { analyzeQ003 } from "@/lib/reports/q003";
import { MetricCard, CalloutBox, useChartColors } from "./shared";

function CategoryTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: { category: string; count: number; vendors: number; departments: number } }[];
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
      <p className="text-sm font-medium text-gray-200 mb-1">{d.category}</p>
      <p className="text-xs text-gray-400">{d.count} initiatives</p>
      <p className="text-xs text-gray-400">{d.vendors} vendors</p>
      <p className="text-xs text-gray-400">{d.departments} departments</p>
    </div>
  );
}

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q003Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ003(), []);
  const chart = useChartColors();

  const chartData = data.categoryGroups.map((g) => ({
    category: g.category.length > 25 ? g.category.slice(0, 23) + "..." : g.category,
    fullCategory: g.category,
    count: g.initiatives.length,
    vendors: g.vendors.length,
    departments: g.departments.length,
  }));

  const multiCat = data.categoryGroups.filter((g) => g.initiatives.length > 1);

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.categoryGroups.length} categories across the portfolio.{" "}
        {data.categoriesWithMultipleInitiatives > 0 && (
          <span className="text-amber-400">
            {data.categoriesWithMultipleInitiatives} categories have multiple initiatives.{" "}
          </span>
        )}
        {data.totalDuplicationRisk > 0 && (
          <span className="text-amber-400">
            {data.totalDuplicationRisk} department-level overlap{data.totalDuplicationRisk === 1 ? "" : "s"} detected.
          </span>
        )}
        {data.totalDuplicationRisk === 0 && (
          <span className="text-green-400">No department-level duplication detected.</span>
        )}
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Categories" value={`${data.categoryGroups.length}`} />
        <MetricCard label="Multi-Initiative" value={`${data.categoriesWithMultipleInitiatives}`} detail="categories with 2+ initiatives" />
        <MetricCard label="Dept Overlaps" value={`${data.totalDuplicationRisk}`} detail="same category, shared departments" />
        <MetricCard label="Unique Vendors" value={`${new Set(data.categoryGroups.flatMap((g) => g.vendors)).size}`} />
      </div>

      {/* Category Bar Chart */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Initiatives by Category
        </h3>
        <ResponsiveContainer width="100%" height={Math.max(300, chartData.length * 35)}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
            <XAxis type="number" tick={{ fill: chart.tick, fontSize: 12 }} axisLine={{ stroke: chart.axis }} tickLine={false} />
            <YAxis type="category" dataKey="category" width={200} tick={{ fill: chart.tickLabel, fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip content={<CategoryTooltip />} cursor={{ fill: "rgba(148, 163, 184, 0.08)" }} />
            <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
              {chartData.map((entry) => (
                <Cell key={entry.fullCategory} fill={entry.count > 1 ? "#f59e0b" : "#3b82f6"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Overlaps */}
      {data.overlaps.length > 0 && (
        <CalloutBox type="warning" title="Department Overlaps">
          <div className="space-y-3">
            {data.overlaps.map((o, idx) => (
              <div key={idx} className="text-sm text-gray-400">
                <div className="flex gap-2 items-baseline">
                  <button onClick={() => onInitiativeClick?.(o.initA)} className="text-gray-300 hover:text-blue-300 transition-colors">
                    {o.nameA}
                  </button>
                  <span className="text-gray-600">+</span>
                  <button onClick={() => onInitiativeClick?.(o.initB)} className="text-gray-300 hover:text-blue-300 transition-colors">
                    {o.nameB}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  Shared departments: {o.sharedDepartments.join(", ")}
                  {o.sameVendor && " (same vendor)"}
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Categories with multiple initiatives */}
      {multiCat.length > 0 && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg overflow-hidden">
          <div className="p-5 pb-3">
            <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest">
              Categories with Multiple Initiatives
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50">
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Category</th>
                  <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Initiatives</th>
                  <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Vendors</th>
                  <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Departments</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/30">
                {multiCat.map((g) => (
                  <tr key={g.category} className="hover:bg-slate-700/20 transition-colors">
                    <td className="px-5 py-3 text-gray-300 font-medium">{g.category}</td>
                    <td className="px-3 py-3">
                      <div className="space-y-1">
                        {g.initiatives.map((i) => (
                          <button key={i.id} onClick={() => onInitiativeClick?.(i.id)} className="block text-xs text-gray-400 hover:text-blue-300 transition-colors text-left">
                            {i.name}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-xs text-gray-400">{g.vendors.join(", ")}</td>
                    <td className="px-3 py-3 text-xs text-gray-400">{g.departments.join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-blue-400 uppercase tracking-widest mb-4">
          Recommendation
        </h3>
        <div className="text-[17px] leading-relaxed text-gray-200 space-y-4">
          {data.overlaps.length > 0 ? (
            <p>
              Review the {data.overlaps.length} department-level overlaps for potential consolidation.
              Initiatives in the same category serving the same departments may represent duplicated
              effort and spending. Consider whether consolidation or differentiation
              (by use case or population) is the right approach.
            </p>
          ) : (
            <p>
              No significant duplication detected. The portfolio shows good
              differentiation across categories and departments. Continue
              monitoring as new initiatives are proposed.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
