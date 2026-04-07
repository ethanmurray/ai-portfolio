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
import { analyzeQ015 } from "@/lib/reports/q015";
import { formatDollars, MetricCard, CalloutBox, StatusBadge, useChartColors } from "./shared";

function ConfTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: { name: string; score: number; months: number; tier: string; roi: number } }[];
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
      <p className="text-sm font-medium text-gray-200 mb-1">{d.name}</p>
      <p className="text-xs text-gray-400">Confidence: {d.score}/100 ({d.tier})</p>
      <p className="text-xs text-gray-400">{d.months} months of data</p>
      <p className="text-xs text-gray-400">ROI claimed: {formatDollars(d.roi)}</p>
    </div>
  );
}

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q015Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ015(), []);
  const chart = useChartColors();

  const chartData = data.initiatives.map((i) => ({
    id: i.id,
    name: i.name.length > 30 ? i.name.slice(0, 28) + "..." : i.name,
    fullName: i.name,
    score: i.confidenceScore,
    months: i.monthsOfData,
    tier: i.confidenceTier,
    roi: i.roiCumulative,
  }));

  const tierColor = (tier: string) =>
    tier === "strong" ? "#22c55e" : tier === "moderate" ? "#f59e0b" : "#ef4444";

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        ROI evidence quality across {data.initiatives.length} initiatives:{" "}
        <span className="text-green-400">{data.strongEvidence.length} strong</span>,{" "}
        <span className="text-amber-400">{data.moderateEvidence.length} moderate</span>,{" "}
        <span className="text-red-400">{data.weakEvidence.length} weak</span>.
        Average confidence score: {Math.round(data.averageConfidence)}/100.
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Strong Evidence" value={`${data.strongEvidence.length}`} detail="score >= 65" />
        <MetricCard label="Moderate Evidence" value={`${data.moderateEvidence.length}`} detail="score 40-64" />
        <MetricCard label="Weak Evidence" value={`${data.weakEvidence.length}`} detail="score < 40" />
        <MetricCard label="Avg Confidence" value={`${Math.round(data.averageConfidence)}`} detail="out of 100" />
      </div>

      {/* Confidence Bar Chart */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          ROI Evidence Confidence Score
        </h3>
        <p className="text-xs text-gray-500 mb-5">
          Scored on adoption data, error rate stability, data completeness, and ROI trajectory
        </p>
        <ResponsiveContainer width="100%" height={Math.max(350, chartData.length * 28)}>
          <BarChart data={chartData} layout="vertical" margin={{ top: 0, right: 24, bottom: 0, left: 8 }}>
            <XAxis type="number" domain={[0, 100]} tick={{ fill: chart.tick, fontSize: 12 }} axisLine={{ stroke: chart.axis }} tickLine={false} />
            <YAxis type="category" dataKey="name" width={220} tick={{ fill: chart.tickLabel, fontSize: 12 }} axisLine={false} tickLine={false} />
            <Tooltip content={<ConfTooltip />} cursor={{ fill: "rgba(148, 163, 184, 0.08)" }} />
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
                <Cell key={entry.fullName} fill={tierColor(entry.tier)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
        <div className="flex gap-5 mt-4">
          {[
            { label: "Strong", color: "#22c55e" },
            { label: "Moderate", color: "#f59e0b" },
            { label: "Weak", color: "#ef4444" },
          ].map((l) => (
            <div key={l.label} className="flex items-center gap-1.5">
              <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: l.color }} />
              <span className="text-xs text-gray-500">{l.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Strong Evidence */}
      {data.strongEvidence.length > 0 && (
        <CalloutBox type="positive" title="Board-Ready Evidence">
          <div className="space-y-2">
            {data.strongEvidence.slice(0, 5).map((i) => (
              <div key={i.id} className="flex items-baseline justify-between">
                <button onClick={() => onInitiativeClick?.(i.id)} className="text-sm text-gray-300 hover:text-blue-300 transition-colors text-left">
                  {i.name}
                </button>
                <span className="text-sm text-green-400">
                  {i.confidenceScore}/100 — {i.monthsOfData}mo data
                </span>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Weak Evidence */}
      {data.weakEvidence.length > 0 && (
        <CalloutBox type="warning" title="Insufficient Evidence">
          <div className="space-y-4">
            {data.weakEvidence.map((i) => (
              <div key={i.id}>
                <button onClick={() => onInitiativeClick?.(i.id)} className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left">
                  {i.name}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  Confidence: {i.confidenceScore}/100. Only {i.monthsOfData} months of data.
                  Claims {formatDollars(i.roiCumulative)} ROI but evidence is thin.
                  {!i.hasStableErrorRate && " Error rates are unstable."}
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
            {data.strongEvidence.length} initiatives have board-defensible ROI evidence.
            These should be highlighted in executive reporting with full confidence.
          </p>
          {data.weakEvidence.length > 0 && (
            <p>
              <strong className="text-amber-400">Strengthen evidence:</strong>{" "}
              {data.weakEvidence.map((i) => i.name).join(", ")} need more data
              collection before their ROI claims can be defended. Consider
              extending measurement periods and adding independent validation.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
