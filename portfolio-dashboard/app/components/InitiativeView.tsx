"use client";

import { useMemo } from "react";
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  getInitiativeDetail,
  type InitiativeDetail,
  type InitiativeRisk,
  type InitiativeProjection,
} from "@/lib/reports/initiative";
import {
  User,
  Building2,
  Calendar,
  Shield,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Users,
  Code2,
  Stethoscope,
  Ban,
} from "lucide-react";
import { useTheme } from "./ThemeProvider";

// --- Formatting helpers ---

function formatDollars(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

function formatPercent(n: number): string {
  return `${(n * 100).toFixed(0)}%`;
}

function formatMonth(m: string): string {
  const [year, month] = m.split("-");
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${months[parseInt(month) - 1]} '${year.slice(2)}`;
}

// --- Style maps ---

const statusBadge: Record<string, string> = {
  production: "bg-green-500/15 text-green-400 border-green-500/30",
  scaling: "bg-blue-500/15 text-blue-400 border-blue-500/30",
  pilot: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  stalled: "bg-red-500/15 text-red-400 border-red-500/30",
};

const severityBadge: Record<string, string> = {
  low: "bg-gray-500/15 text-gray-400",
  medium: "bg-amber-500/15 text-amber-400",
  high: "bg-orange-500/15 text-orange-400",
  critical: "bg-red-500/15 text-red-400",
};

const confidenceBadge: Record<string, string> = {
  high: "bg-green-500/15 text-green-400",
  medium: "bg-amber-500/15 text-amber-400",
  low: "bg-red-500/15 text-red-400",
};

const mitigationBadge: Record<string, string> = {
  identified: "text-amber-400",
  in_progress: "text-blue-400",
  mitigated: "text-green-400",
  accepted: "text-gray-400",
};

function riskScoreColor(score: number): string {
  if (score <= 2) return "text-green-400";
  if (score <= 4) return "text-amber-400";
  if (score <= 6) return "text-orange-400";
  return "text-red-400";
}

// --- Chart tooltips ---

function useChartColors() {
  const { theme } = useTheme();
  return {
    grid: theme === "dark" ? "#1e293b" : "#e2e8f0",
    axis: theme === "dark" ? "#374151" : "#cbd5e1",
    tick: theme === "dark" ? "#6b7280" : "#64748b",
    tickLabel: theme === "dark" ? "#d1d5db" : "#374151",
  };
}

function AdoptionTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: { monthLabel: string; adoptionRate: number; userSatisfaction: number } }[];
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 shadow-xl">
      <p className="text-xs font-medium text-gray-300 mb-1">{d.monthLabel}</p>
      <p className="text-xs text-blue-400">Adoption: {formatPercent(d.adoptionRate)}</p>
      <p className="text-xs text-emerald-400">Satisfaction: {d.userSatisfaction.toFixed(1)}/5</p>
    </div>
  );
}

function RoiTooltip({
  active,
  payload,
}: {
  active?: boolean;
  payload?: { payload: { monthLabel: string; roiCumulative: number } }[];
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 shadow-xl">
      <p className="text-xs font-medium text-gray-300 mb-1">{d.monthLabel}</p>
      <p className="text-xs text-blue-400">Cumulative ROI: {formatDollars(d.roiCumulative)}</p>
    </div>
  );
}

// --- Sub-components ---

function RiskCard({ risk }: { risk: InitiativeRisk }) {
  return (
    <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-4">
      <div className="flex items-center gap-2 mb-2">
        <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${severityBadge[risk.severity] || "bg-gray-500/15 text-gray-400"}`}>
          {risk.severity}
        </span>
        <span className="text-xs text-gray-500 capitalize">
          {risk.riskType.replace(/_/g, " ")}
        </span>
      </div>
      <p className="text-sm text-gray-300 leading-relaxed mb-3">
        {risk.description}
      </p>
      <div className="flex items-center gap-4 text-xs">
        <span className={mitigationBadge[risk.mitigationStatus] || "text-gray-500"}>
          {risk.mitigationStatus === "in_progress"
            ? "In Progress"
            : risk.mitigationStatus.charAt(0).toUpperCase() + risk.mitigationStatus.slice(1)}
        </span>
        <span className="text-gray-600">
          Reviewed {risk.lastReviewed}
        </span>
      </div>
    </div>
  );
}

function ProjectionCard({ proj }: { proj: InitiativeProjection }) {
  return (
    <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-5">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
        {proj.horizonLabel}
      </p>
      <div className="space-y-2 mb-3">
        <div>
          <p className="text-xl font-semibold text-gray-100">
            {formatDollars(proj.projectedRoi)}
          </p>
          <p className="text-xs text-gray-500">Projected ROI</p>
        </div>
        <div>
          <p className="text-lg font-medium text-gray-200">
            {formatPercent(proj.projectedAdoption)}
          </p>
          <p className="text-xs text-gray-500">Projected Adoption</p>
        </div>
      </div>
      <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium capitalize ${confidenceBadge[proj.confidence] || "bg-gray-500/15 text-gray-400"}`}>
        {proj.confidence} confidence
      </span>
      <p className="text-xs text-gray-500 mt-3 italic leading-relaxed">
        {proj.keyAssumptions}
      </p>
    </div>
  );
}

// --- Main component ---

interface InitiativeViewProps {
  initiativeId: string;
}

export default function InitiativeView({ initiativeId }: InitiativeViewProps) {
  const detail = useMemo(
    () => getInitiativeDetail(initiativeId),
    [initiativeId]
  );

  if (!detail) {
    return (
      <div className="text-center py-16 text-gray-500">
        <p className="text-lg">Initiative not found</p>
      </div>
    );
  }

  const chart = useChartColors();
  const chartData = detail.monthlyMetrics.map((m) => ({
    ...m,
    monthLabel: formatMonth(m.month),
  }));

  const totalFte =
    detail.resources.dataScientists +
    detail.resources.engineers +
    detail.resources.clinicalLiaisons;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <div className="flex items-center gap-3 mb-3">
          <span className={`inline-block px-2.5 py-1 rounded border text-xs font-medium capitalize ${statusBadge[detail.status] || "bg-gray-500/15 text-gray-400"}`}>
            {detail.status}
          </span>
          <span className={`text-sm font-medium ${riskScoreColor(detail.riskScore)}`}>
            <Shield size={14} className="inline mr-1" />
            Risk {detail.riskScore}/10
          </span>
          <span className="text-xs px-2 py-0.5 rounded bg-slate-700/50 text-gray-400">
            {detail.strategicPriority}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-gray-500 mt-3">
          <span className="flex items-center gap-1.5">
            <User size={14} /> {detail.owner}
          </span>
          <span className="flex items-center gap-1.5">
            <Building2 size={14} /> {detail.department}
          </span>
          <span className="flex items-center gap-1.5">
            <Calendar size={14} /> {detail.startDate} → {detail.projectedEndDate}
          </span>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-4 gap-4">
        {[
          {
            label: "Adoption Rate",
            value: formatPercent(detail.latestMetrics.adoptionRate),
            color: detail.latestMetrics.adoptionRate >= 0.7 ? "text-green-400" : detail.latestMetrics.adoptionRate >= 0.4 ? "text-amber-400" : "text-red-400",
          },
          {
            label: "Cumulative ROI",
            value: formatDollars(detail.latestMetrics.roiCumulative),
            color: detail.latestMetrics.roiCumulative >= 0 ? "text-green-400" : "text-red-400",
          },
          {
            label: "User Satisfaction",
            value: `${detail.latestMetrics.userSatisfaction.toFixed(1)}/5`,
            color: detail.latestMetrics.userSatisfaction >= 4 ? "text-green-400" : detail.latestMetrics.userSatisfaction >= 3 ? "text-amber-400" : "text-red-400",
          },
          {
            label: "Error Rate",
            value: `${(detail.latestMetrics.errorRate * 100).toFixed(1)}%`,
            color: detail.latestMetrics.errorRate <= 0.02 ? "text-green-400" : detail.latestMetrics.errorRate <= 0.04 ? "text-amber-400" : "text-red-400",
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-5"
          >
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
              {kpi.label}
            </p>
            <p className={`text-2xl font-semibold ${kpi.color}`}>
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Budget Bar */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-5">
        <div className="flex items-baseline justify-between mb-3">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest">
            Budget
          </h3>
          <p className="text-sm text-gray-400">
            {formatDollars(detail.budgetSpent)} of{" "}
            {formatDollars(detail.budgetAllocated)} spent
            <span className="text-gray-500 ml-1">
              ({formatPercent(detail.budgetPercent)})
            </span>
          </p>
        </div>
        <div className="h-3 bg-slate-700/50 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${
              detail.budgetPercent > 0.9
                ? "bg-red-500"
                : detail.budgetPercent > 0.7
                  ? "bg-amber-500"
                  : "bg-blue-500"
            }`}
            style={{ width: `${Math.min(detail.budgetPercent * 100, 100)}%` }}
          />
        </div>
      </div>

      {/* Trend Charts */}
      <div className="grid grid-cols-2 gap-4">
        {/* Adoption & Satisfaction */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
            Adoption & Satisfaction Trend
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
              <XAxis
                dataKey="monthLabel"
                tick={{ fill: chart.tick, fontSize: 11 }}
                axisLine={{ stroke: chart.axis }}
                tickLine={false}
              />
              <YAxis
                yAxisId="left"
                tick={{ fill: chart.tick, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => `${(v * 100).toFixed(0)}%`}
                domain={[0, 1]}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                tick={{ fill: chart.tick, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                domain={[1, 5]}
              />
              <Tooltip content={<AdoptionTooltip />} />
              <Line
                yAxisId="left"
                type="monotone"
                dataKey="adoptionRate"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
                name="Adoption"
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="userSatisfaction"
                stroke="#10b981"
                strokeWidth={2}
                dot={false}
                name="Satisfaction"
              />
            </LineChart>
          </ResponsiveContainer>
          <div className="flex gap-4 mt-3">
            <span className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className="w-3 h-0.5 bg-blue-500 rounded" /> Adoption
            </span>
            <span className="flex items-center gap-1.5 text-xs text-gray-500">
              <span className="w-3 h-0.5 bg-emerald-500 rounded" /> Satisfaction
            </span>
          </div>
        </div>

        {/* ROI Trend */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
            Cumulative ROI
          </h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
              <XAxis
                dataKey="monthLabel"
                tick={{ fill: chart.tick, fontSize: 11 }}
                axisLine={{ stroke: chart.axis }}
                tickLine={false}
              />
              <YAxis
                tick={{ fill: chart.tick, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                tickFormatter={(v: number) => formatDollars(v)}
              />
              <Tooltip content={<RoiTooltip />} />
              <defs>
                <linearGradient id="roiGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={detail.latestMetrics.roiCumulative >= 0 ? "#3b82f6" : "#ef4444"}
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="95%"
                    stopColor={detail.latestMetrics.roiCumulative >= 0 ? "#3b82f6" : "#ef4444"}
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <Area
                type="monotone"
                dataKey="roiCumulative"
                stroke={detail.latestMetrics.roiCumulative >= 0 ? "#3b82f6" : "#ef4444"}
                strokeWidth={2}
                fill="url(#roiGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-5">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
            FTE Hours Saved (Monthly)
          </p>
          <p className="text-2xl font-semibold text-gray-100">
            {detail.latestMetrics.fteHoursSaved.toLocaleString()}
          </p>
          <p className="text-xs text-gray-500 mt-1">hours in latest month</p>
        </div>
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-5">
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
            Patient Outcomes Delta
          </p>
          <p className={`text-2xl font-semibold ${detail.latestMetrics.patientOutcomesDelta > 0 ? "text-green-400" : "text-gray-300"}`}>
            +{(detail.latestMetrics.patientOutcomesDelta * 100).toFixed(1)}%
          </p>
          <p className="text-xs text-gray-500 mt-1">improvement vs. baseline</p>
        </div>
      </div>

      {/* Projections */}
      {detail.projections.length > 0 && (
        <div>
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
            Projections
          </h3>
          <div className="grid grid-cols-3 gap-4">
            {detail.projections.map((proj) => (
              <ProjectionCard key={proj.horizon} proj={proj} />
            ))}
          </div>
        </div>
      )}

      {/* Risks */}
      {detail.risks.length > 0 && (
        <div>
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
            Risks ({detail.risks.length})
          </h3>
          <div className="grid grid-cols-1 gap-3">
            {detail.risks
              .sort((a, b) => {
                const order: Record<string, number> = { critical: 0, high: 1, medium: 2, low: 3 };
                return (order[a.severity] ?? 4) - (order[b.severity] ?? 4);
              })
              .map((risk, idx) => (
                <RiskCard key={idx} risk={risk} />
              ))}
          </div>
        </div>
      )}

      {/* Resources */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-5">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Resources
        </h3>
        <div className="flex gap-6">
          <div className="flex items-center gap-2">
            <Code2 size={16} className="text-blue-400" />
            <div>
              <p className="text-lg font-medium text-gray-200">
                {detail.resources.dataScientists}
              </p>
              <p className="text-xs text-gray-500">Data Scientists</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Users size={16} className="text-blue-400" />
            <div>
              <p className="text-lg font-medium text-gray-200">
                {detail.resources.engineers}
              </p>
              <p className="text-xs text-gray-500">Engineers</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Stethoscope size={16} className="text-blue-400" />
            <div>
              <p className="text-lg font-medium text-gray-200">
                {detail.resources.clinicalLiaisons}
              </p>
              <p className="text-xs text-gray-500">Clinical Liaisons</p>
            </div>
          </div>
          <div className="flex items-center gap-2 ml-2">
            <span className="text-sm text-gray-500">
              {totalFte} FTE total
            </span>
          </div>
        </div>
        {detail.resources.blockedBy && (
          <div className="flex items-center gap-2 mt-4 text-sm text-amber-400">
            <Ban size={14} />
            <span>
              Blocked by: {detail.resources.blockedByName || detail.resources.blockedBy}
            </span>
          </div>
        )}
      </div>

      {/* Description */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          About This Initiative
        </h3>
        <p className="text-[15px] leading-relaxed text-gray-300">
          {detail.description}
        </p>
      </div>
    </div>
  );
}
