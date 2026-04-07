"use client";

import { useMemo } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { analyzeQ059 } from "@/lib/reports/q059";
import { formatDollars, MetricCard, CalloutBox, useChartColors } from "./shared";

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q059Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ059(), []);
  const chart = useChartColors();

  const resourceData = data.allInitiatives
    .filter((i) => i.totalStaff > 0)
    .sort((a, b) => b.totalStaff - a.totalStaff)
    .slice(0, 15)
    .map((i) => ({
      id: i.id,
      name: i.name.length > 25 ? i.name.slice(0, 23) + "..." : i.name,
      fullName: i.name,
      ds: i.dataScientists,
      eng: i.engineers,
      cl: i.clinicalLiaisons,
    }));

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.blockedByDependency.length > 0 && (
          <span className="text-red-400">
            {data.blockedByDependency.length} initiative{data.blockedByDependency.length === 1 ? " is" : "s are"} blocked
            by dependencies.{" "}
          </span>
        )}
        {data.resourceConstrained.length > 0 && (
          <span className="text-amber-400">
            {data.resourceConstrained.length} resource-constrained.{" "}
          </span>
        )}
        Total staff: {data.resources.totalStaff} across {data.allInitiatives.length} initiatives.
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Blocked" value={`${data.blockedByDependency.length}`} detail="by dependencies" />
        <MetricCard label="Resource Gaps" value={`${data.resourceConstrained.length}`} detail="missing key staff" />
        <MetricCard label="Total Staff" value={`${data.resources.totalStaff}`} detail={`${data.resources.totalEngineers} eng, ${data.resources.totalDataScientists} DS`} />
        <MetricCard label="Clinical Liaisons" value={`${data.resources.totalClinicalLiaisons}`} />
      </div>

      {/* Blocked by Dependencies */}
      {data.blockedByDependency.length > 0 && (
        <CalloutBox type="critical" title="Blocked by Dependencies">
          <div className="space-y-4">
            {data.blockedByDependency.map((i) => (
              <div key={i.id}>
                <button onClick={() => onInitiativeClick?.(i.id)} className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left">
                  {i.name}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  Blocked by:{" "}
                  <button onClick={() => i.blockedById && onInitiativeClick?.(i.blockedById)} className="text-blue-300 hover:text-blue-200 transition-colors">
                    {i.blockedByName}
                  </button>
                  . Budget utilization: {(i.budgetUtilization * 100).toFixed(0)}% ({formatDollars(i.budgetSpent)} of {formatDollars(i.budgetAllocated)}).
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Block Chains */}
      {data.blockChains.length > 0 && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
            Dependency Chains
          </h3>
          <div className="space-y-4">
            {data.blockChains.map((chain) => (
              <div key={chain.root} className="flex items-start gap-3">
                <div className="flex-shrink-0 mt-1 w-3 h-3 rounded-full bg-red-400" />
                <div>
                  <button
                    onClick={() => onInitiativeClick?.(chain.root)}
                    className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors"
                  >
                    {chain.rootName}
                  </button>
                  <p className="text-xs text-gray-500">
                    Blocks: {chain.blocked.join(", ")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Resource Gaps */}
      {data.resourceConstrained.length > 0 && (
        <CalloutBox type="warning" title="Resource Constraints">
          <div className="space-y-4">
            {data.resourceConstrained.map((i) => (
              <div key={i.id}>
                <button onClick={() => onInitiativeClick?.(i.id)} className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left">
                  {i.name}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  {i.resourceGap}. Current staff: {i.totalStaff} ({i.engineers} eng, {i.dataScientists} DS, {i.clinicalLiaisons} clinical).
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Resource Allocation Chart */}
      {resourceData.length > 0 && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
            Resource Allocation by Initiative
          </h3>
          <ResponsiveContainer width="100%" height={Math.max(300, resourceData.length * 32)}>
            <BarChart data={resourceData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
              <XAxis type="number" tick={{ fill: chart.tick, fontSize: 12 }} axisLine={{ stroke: chart.axis }} tickLine={false} />
              <YAxis type="category" dataKey="name" width={200} tick={{ fill: chart.tickLabel, fontSize: 12 }} axisLine={false} tickLine={false} />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload;
                  return (
                    <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
                      <p className="text-sm font-medium text-gray-200 mb-1">{d.fullName}</p>
                      <p className="text-xs text-blue-400">Engineers: {d.eng}</p>
                      <p className="text-xs text-purple-400">Data Scientists: {d.ds}</p>
                      <p className="text-xs text-green-400">Clinical Liaisons: {d.cl}</p>
                    </div>
                  );
                }}
                cursor={{ fill: "rgba(148, 163, 184, 0.08)" }}
              />
              <Legend wrapperStyle={{ fontSize: 12, color: "#9ca3af" }} />
              <Bar dataKey="eng" stackId="staff" name="Engineers" fill="#3b82f6" barSize={20} />
              <Bar dataKey="ds" stackId="staff" name="Data Scientists" fill="#a855f7" barSize={20} />
              <Bar dataKey="cl" stackId="staff" name="Clinical Liaisons" fill="#22c55e" radius={[0, 4, 4, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-blue-400 uppercase tracking-widest mb-4">
          Recommendation
        </h3>
        <div className="text-[17px] leading-relaxed text-gray-200 space-y-4">
          {data.blockedByDependency.length > 0 && (
            <p>
              <strong className="text-red-400">Unblock dependencies:</strong>{" "}
              {data.blockedByDependency.length} initiative{data.blockedByDependency.length === 1 ? " is" : "s are"} waiting
              on upstream work. Accelerating the blocking initiatives should be a
              priority to unlock downstream value.
            </p>
          )}
          {data.resourceConstrained.length > 0 && (
            <p>
              <strong className="text-amber-400">Address resource gaps:</strong>{" "}
              {data.resourceConstrained.length} initiatives lack key staff.
              Consider cross-training, temporary assignments, or hiring to fill
              the most critical gaps.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
