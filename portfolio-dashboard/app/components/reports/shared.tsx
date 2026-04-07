"use client";

import {
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Info,
} from "lucide-react";
import type { ReactNode } from "react";
import { useTheme } from "../ThemeProvider";

// ── Chart Colors (theme-aware) ──────────────────────────────────

export function useChartColors() {
  const { theme } = useTheme();
  return {
    grid: theme === "dark" ? "#1e293b" : "#e2e8f0",
    axis: theme === "dark" ? "#374151" : "#cbd5e1",
    tick: theme === "dark" ? "#6b7280" : "#64748b",
    tickLabel: theme === "dark" ? "#d1d5db" : "#374151",
    labelFill: theme === "dark" ? "#6b7280" : "#64748b",
    cursor: theme === "dark" ? "rgba(148, 163, 184, 0.08)" : "rgba(0, 0, 0, 0.04)",
  };
}

// ── Number Formatters ────────────────────────────────────────────

export function formatDollars(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(0)}K`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function formatPercent(n: number): string {
  return `${(n * 100).toFixed(0)}%`;
}

export function formatNumber(n: number): string {
  return n.toLocaleString();
}

// ── Trend Icon ───────────────────────────────────────────────────

export function TrendIcon({ trend }: { trend: "up" | "down" | "flat" }) {
  if (trend === "up")
    return <TrendingUp size={14} className="text-green-400" />;
  if (trend === "down")
    return <TrendingDown size={14} className="text-red-400" />;
  return <Minus size={14} className="text-gray-500" />;
}

// ── Status Maps ──────────────────────────────────────────────────

export const statusColors: Record<string, string> = {
  production: "#22c55e",
  scaling: "#3b82f6",
  pilot: "#f59e0b",
  stalled: "#ef4444",
};

export const statusBadgeStyles: Record<string, string> = {
  production: "bg-green-500/15 text-green-400",
  scaling: "bg-blue-500/15 text-blue-400",
  pilot: "bg-amber-500/15 text-amber-400",
  stalled: "bg-red-500/15 text-red-400",
};

export const severityColors: Record<string, string> = {
  critical: "#ef4444",
  high: "#f97316",
  medium: "#f59e0b",
  low: "#22c55e",
};

export const severityBadgeStyles: Record<string, string> = {
  critical: "bg-red-500/15 text-red-400",
  high: "bg-orange-500/15 text-orange-400",
  medium: "bg-amber-500/15 text-amber-400",
  low: "bg-green-500/15 text-green-400",
};

// ── MetricCard ───────────────────────────────────────────────────

export function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-5">
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-2">
        {label}
      </p>
      <p className="text-2xl font-semibold text-gray-100">{value}</p>
      {detail && <p className="text-xs text-gray-500 mt-1">{detail}</p>}
    </div>
  );
}

// ── CalloutBox ───────────────────────────────────────────────────

const calloutConfig = {
  positive: {
    border: "border-green-500/60",
    bg: "bg-green-500/5",
    icon: <CheckCircle2 size={18} className="text-green-400" />,
    titleColor: "text-green-300",
  },
  warning: {
    border: "border-amber-500/60",
    bg: "bg-amber-500/5",
    icon: <AlertTriangle size={18} className="text-amber-400" />,
    titleColor: "text-amber-300",
  },
  critical: {
    border: "border-red-500/60",
    bg: "bg-red-500/5",
    icon: <XCircle size={18} className="text-red-400" />,
    titleColor: "text-red-300",
  },
  neutral: {
    border: "border-blue-500/60",
    bg: "bg-blue-500/5",
    icon: <Info size={18} className="text-blue-400" />,
    titleColor: "text-blue-300",
  },
};

export function CalloutBox({
  type,
  title,
  children,
}: {
  type: "positive" | "warning" | "critical" | "neutral";
  title: string;
  children: ReactNode;
}) {
  const cfg = calloutConfig[type];
  return (
    <div className={`border-l-4 ${cfg.border} ${cfg.bg} rounded-r-lg p-5`}>
      <div className="flex items-center gap-2 mb-3">
        {cfg.icon}
        <h3
          className={`text-sm font-semibold ${cfg.titleColor} uppercase tracking-wider`}
        >
          {title}
        </h3>
      </div>
      {children}
    </div>
  );
}

// ── InitiativeRow ────────────────────────────────────────────────

export function InitiativeRow({
  id,
  name,
  department,
  onClick,
}: {
  id: string;
  name: string;
  department?: string;
  onClick?: (id: string) => void;
}) {
  return (
    <div>
      <button
        onClick={() => onClick?.(id)}
        className="text-sm text-gray-300 hover:text-blue-300 transition-colors text-left"
      >
        {name}
      </button>
      {department && <div className="text-xs text-gray-600">{department}</div>}
    </div>
  );
}

// ── ChartTooltip ─────────────────────────────────────────────────

export function ChartTooltip({
  active,
  payload,
  labelKey = "name",
  valueFormatter,
  items,
}: {
  active?: boolean;
  payload?: { payload: Record<string, unknown> }[];
  labelKey?: string;
  valueFormatter?: (key: string, value: unknown) => string;
  items?: { key: string; label: string }[];
}) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-4 py-3 shadow-xl">
      <p className="text-sm font-medium text-gray-200 mb-1">
        {String(d[labelKey] ?? "")}
      </p>
      {items?.map((item) => (
        <p key={item.key} className="text-xs text-gray-400">
          {item.label}:{" "}
          {valueFormatter
            ? valueFormatter(item.key, d[item.key])
            : String(d[item.key] ?? "")}
        </p>
      ))}
    </div>
  );
}

// ── Section Header ───────────────────────────────────────────────

export function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
      <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-1">
        {title}
      </h3>
      {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
    </div>
  );
}

// ── StatusBadge ──────────────────────────────────────────────────

export function StatusBadge({
  status,
  map = statusBadgeStyles,
}: {
  status: string;
  map?: Record<string, string>;
}) {
  return (
    <span
      className={`inline-block px-2 py-0.5 rounded text-xs font-medium capitalize ${map[status] || "bg-gray-500/15 text-gray-400"}`}
    >
      {status}
    </span>
  );
}
