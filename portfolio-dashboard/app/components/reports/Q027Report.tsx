"use client";

import { useMemo } from "react";
import { analyzeQ027 } from "@/lib/reports/q027";
import { MetricCard, CalloutBox, StatusBadge, severityBadgeStyles } from "./shared";

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q027Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ027(), []);

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.staleValidations.length === 0 ? (
          <span className="text-green-400">
            All {data.validationStatuses.length} risk validations are current (reviewed within 90 days).
            Governance is strong.
          </span>
        ) : (
          <>
            <span className="text-amber-400">
              {data.staleValidations.length} risk validation{data.staleValidations.length === 1 ? "" : "s"} overdue
            </span>
            {" "}(not reviewed in &gt;90 days). Average review age: {Math.round(data.averageDaysSinceReview)} days.
          </>
        )}
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Total Validations" value={`${data.validationStatuses.length}`} />
        <MetricCard label="Stale (>90d)" value={`${data.staleValidations.length}`} detail={data.staleValidations.length === 0 ? "none overdue" : "need review"} />
        <MetricCard label="Current" value={`${data.currentValidations.length}`} detail="reviewed within 90 days" />
        <MetricCard label="Avg Age" value={`${Math.round(data.averageDaysSinceReview)}d`} detail="days since last review" />
      </div>

      {data.staleValidations.length > 0 ? (
        <CalloutBox type="warning" title="Overdue Validations">
          <div className="space-y-4">
            {data.staleValidations.map((v, idx) => (
              <div key={idx}>
                <button
                  onClick={() => onInitiativeClick?.(v.initiativeId)}
                  className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left"
                >
                  {v.initiativeName}
                </button>
                <p className="text-sm text-gray-400 mt-1">
                  <StatusBadge status={v.severity} map={severityBadgeStyles} />{" "}
                  {v.riskType} risk — last reviewed {v.daysSinceReview} days ago ({v.lastReviewed})
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      ) : (
        <CalloutBox type="positive" title="Clean Governance">
          <p className="text-sm text-gray-400">
            All risk validations have been reviewed within the 90-day threshold.
            The oldest review was {data.oldestReview?.daysSinceReview ?? 0} days ago
            ({data.oldestReview?.initiativeName ?? "N/A"}).
          </p>
        </CalloutBox>
      )}

      {/* Full Validation Table */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg overflow-hidden">
        <div className="p-5 pb-3">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest">
            All Risk Validation Dates
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Initiative</th>
                <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Risk Type</th>
                <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Severity</th>
                <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Last Reviewed</th>
                <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Days Ago</th>
                <th className="text-center px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {data.validationStatuses.map((v, idx) => (
                <tr key={idx} className={`hover:bg-slate-700/20 transition-colors ${v.isStale ? "bg-amber-500/5" : ""}`}>
                  <td className="px-5 py-3">
                    <button onClick={() => onInitiativeClick?.(v.initiativeId)} className="text-gray-300 hover:text-blue-300 transition-colors text-left">
                      {v.initiativeName}
                    </button>
                  </td>
                  <td className="px-3 py-3 text-gray-400 capitalize">{v.riskType.replace(/_/g, " ")}</td>
                  <td className="px-3 py-3"><StatusBadge status={v.severity} map={severityBadgeStyles} /></td>
                  <td className="px-3 py-3 text-gray-400">{v.lastReviewed}</td>
                  <td className={`px-3 py-3 text-right tabular-nums ${v.isStale ? "text-amber-400 font-medium" : "text-gray-400"}`}>
                    {v.daysSinceReview}
                  </td>
                  <td className="px-3 py-3 text-center">
                    {v.isStale ? (
                      <span className="text-xs text-amber-400">Overdue</span>
                    ) : (
                      <span className="text-xs text-green-400">Current</span>
                    )}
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
          {data.staleValidations.length > 0 ? (
            <p>
              Schedule reviews for the {data.staleValidations.length} overdue validations
              within the next two weeks. Prioritize high-severity risks. Establish
              automated reminders when validations approach the 90-day threshold.
            </p>
          ) : (
            <p>
              The risk validation process is well-maintained. Continue the current
              review cadence. Consider tightening the review threshold to 60 days
              for critical-severity risks.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
