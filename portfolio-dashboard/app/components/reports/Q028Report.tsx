"use client";

import { useMemo } from "react";
import { analyzeQ028 } from "@/lib/reports/q028";
import { MetricCard, CalloutBox, StatusBadge, statusBadgeStyles } from "./shared";

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q028Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ028(), []);

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.totalGoverned} AI tools are formally governed across{" "}
        {data.departmentsCovered.length} departments.{" "}
        <span className="text-amber-400">
          Shadow AI usage cannot be assessed from portfolio data alone — a formal
          audit is recommended.
        </span>
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Governed Tools" value={`${data.totalGoverned}`} detail="formally tracked" />
        <MetricCard label="Departments" value={`${data.departmentsCovered.length}`} detail="with AI coverage" />
        <MetricCard label="Approved Vendors" value={`${data.vendorsCovered.length}`} detail="under governance" />
        <MetricCard label="Categories" value={`${data.categoriesCovered.length}`} detail="AI use cases" />
      </div>

      <CalloutBox type="warning" title="Shadow AI Risk Assessment">
        <div className="space-y-3">
          <p className="text-sm text-gray-400">
            {data.shadowRiskAssessment}
          </p>
          <div className="text-sm text-gray-400">
            <strong className="text-amber-300">Common shadow AI vectors to audit:</strong>
            <ul className="list-disc list-inside mt-2 space-y-1">
              <li>ChatGPT, Claude, or other LLMs used for clinical documentation drafting</li>
              <li>Personal AI assistants for scheduling or administrative tasks</li>
              <li>Unauthorized image analysis or diagnostic tools</li>
              <li>Department-purchased AI add-ons not registered with IT</li>
              <li>Browser-based AI tools accessing PHI</li>
            </ul>
          </div>
        </div>
      </CalloutBox>

      <CalloutBox type="positive" title="What IS Governed">
        <p className="text-sm text-gray-400 mb-3">
          The following {data.totalGoverned} tools are formally tracked with metrics, risk
          assessments, and budget oversight:
        </p>
        <div className="space-y-2">
          {data.governedTools.map((t) => (
            <div key={t.id} className="flex items-center justify-between">
              <button
                onClick={() => onInitiativeClick?.(t.id)}
                className="text-sm text-gray-300 hover:text-blue-300 transition-colors text-left"
              >
                {t.name}
              </button>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-500">{t.vendor}</span>
                <StatusBadge status={t.status} map={statusBadgeStyles} />
              </div>
            </div>
          ))}
        </div>
      </CalloutBox>

      {/* Covered Categories */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Governed AI Categories
        </h3>
        <div className="flex flex-wrap gap-2">
          {data.categoriesCovered.map((cat) => (
            <span key={cat} className="px-3 py-1 bg-blue-500/10 text-blue-400 rounded-full text-xs">
              {cat}
            </span>
          ))}
        </div>
      </div>

      {/* Covered Vendors */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
          Approved Vendors
        </h3>
        <div className="flex flex-wrap gap-2">
          {data.vendorsCovered.map((v) => (
            <span key={v} className="px-3 py-1 bg-green-500/10 text-green-400 rounded-full text-xs">
              {v}
            </span>
          ))}
        </div>
      </div>

      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h3 className="text-xs font-medium text-blue-400 uppercase tracking-widest mb-4">
          Recommendation
        </h3>
        <div className="text-[17px] leading-relaxed text-gray-200 space-y-4">
          <p>
            <strong className="text-amber-400">Conduct a shadow AI audit</strong>{" "}
            across all clinical and administrative departments within the next 60 days.
            Focus on identifying any AI tools being used outside the governed portfolio.
          </p>
          <p>
            Consider implementing: (1) network-level monitoring for AI service APIs,
            (2) a self-reporting amnesty period for departments to disclose unauthorized
            tools, and (3) a lightweight approval process for new AI tools to reduce
            the incentive for shadow usage.
          </p>
        </div>
      </div>
    </div>
  );
}
