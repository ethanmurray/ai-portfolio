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
import { analyzeQ041 } from "@/lib/reports/q041";
import { MetricCard, CalloutBox, useChartColors } from "./shared";

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q041Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ041(), []);
  const chart = useChartColors();

  const chartData = data.departments.map((d) => ({
    dept: d.department,
    count: d.initiativeCount,
    hasProduction: d.hasProduction,
  }));

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.departments.length} departments with AI coverage.{" "}
        {data.wellServed.length} well-served.{" "}
        {data.underserved.length > 0 && (
          <span className="text-amber-400">
            {data.underserved.length} underserved (1 or fewer initiatives, no production deployment).
          </span>
        )}
        {" "}Average: {data.averageInitiativesPerDept.toFixed(1)} initiatives per department.
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Departments" value={`${data.departments.length}`} detail="with any AI initiative" />
        <MetricCard label="Well-Served" value={`${data.wellServed.length}`} detail="3+ initiatives or production" />
        <MetricCard label="Underserved" value={`${data.underserved.length}`} detail="minimal AI coverage" />
        <MetricCard label="Avg Coverage" value={`${data.averageInitiativesPerDept.toFixed(1)}`} detail="initiatives per department" />
      </div>

      {/* Department Coverage Bar Chart */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          AI Initiatives per Department
        </h3>
        <p className="text-xs text-gray-500 mb-5">
          Blue = has production deployment, amber = pilot only
        </p>
        <ResponsiveContainer width="100%" height={Math.max(350, chartData.length * 28)}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
            <XAxis type="number" tick={{ fill: chart.tick, fontSize: 12 }} axisLine={{ stroke: chart.axis }} tickLine={false} />
            <YAxis type="category" dataKey="dept" width={180} tick={{ fill: chart.tickLabel, fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const d = payload[0].payload;
                return (
                  <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
                    <p className="text-sm font-medium text-gray-200 mb-1">{d.dept}</p>
                    <p className="text-xs text-gray-400">{d.count} initiative{d.count === 1 ? "" : "s"}</p>
                    <p className="text-xs text-gray-400">{d.hasProduction ? "Has production deployment" : "No production deployment"}</p>
                  </div>
                );
              }}
              cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
            />
            <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={20}>
              {chartData.map((entry) => (
                <Cell key={entry.dept} fill={entry.hasProduction ? "#3b82f6" : "#f59e0b"} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex gap-5 mt-4">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: "#3b82f6" }} />
            <span className="text-xs text-gray-500">Has production</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: "#f59e0b" }} />
            <span className="text-xs text-gray-500">Pilot only</span>
          </div>
        </div>
      </div>

      {/* Underserved */}
      {data.underserved.length > 0 && (
        <CalloutBox type="warning" title="Underserved Departments">
          <div className="space-y-3">
            {data.underserved.map((d) => (
              <div key={d.department}>
                <p className="text-sm font-medium text-gray-200">{d.department}</p>
                <p className="text-sm text-gray-400 mt-1">
                  {d.initiativeCount === 0
                    ? "No AI initiatives"
                    : `${d.initiativeCount} initiative: ${d.initiatives.map((i) => i.name).join(", ")}`}
                  . No production deployment.
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Well-Served */}
      <CalloutBox type="positive" title="Well-Served Departments">
        <div className="space-y-3">
          {data.wellServed.slice(0, 5).map((d) => (
            <div key={d.department}>
              <p className="text-sm font-medium text-gray-200">{d.department}</p>
              <p className="text-sm text-gray-400 mt-1">
                {d.initiativeCount} initiatives ({d.hasProduction ? "production active" : "pilot stage"})
              </p>
            </div>
          ))}
        </div>
      </CalloutBox>

      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-blue-400 uppercase tracking-widest mb-4">
          Recommendation
        </h3>
        <div className="text-[17px] leading-relaxed text-gray-200 space-y-4">
          {data.underserved.length > 0 ? (
            <p>
              {data.underserved.length} department{data.underserved.length === 1 ? " has" : "s have"} minimal
              AI coverage. Assess whether these departments have unmet AI needs or
              if the current low coverage is appropriate given their workflows.
              Prioritize departments with high patient volume or operational complexity.
            </p>
          ) : (
            <p>
              All departments have meaningful AI coverage. Focus on deepening
              adoption in existing initiatives rather than expanding breadth.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
