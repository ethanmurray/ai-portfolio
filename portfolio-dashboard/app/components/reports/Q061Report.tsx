"use client";

import { useMemo } from "react";
import { analyzeQ061 } from "@/lib/reports/q061";
import {
  MetricCard,
  CalloutBox,
  StatusBadge,
  severityBadgeStyles,
} from "./shared";

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q061Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ061(), []);

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.totalSecurityRisks} technical and data integrity risks across{" "}
        {data.initiativesWithSecurityRisk} initiatives.{" "}
        {data.gapsExist ? (
          <span className="text-red-400">
            Security gaps exist — high/critical risks without full mitigation.
          </span>
        ) : (
          <span className="text-green-400">
            No unmitigated high/critical security risks.
          </span>
        )}
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Security Risks" value={`${data.totalSecurityRisks}`} detail="technical + data quality" />
        <MetricCard label="Initiatives" value={`${data.initiativesWithSecurityRisk}`} detail="with security risks" />
        <MetricCard label="Being Mitigated" value={`${data.unmitigatedCount}`} detail="active mitigation" />
        <MetricCard label="Gaps Exist" value={data.gapsExist ? "Yes" : "No"} detail={data.gapsExist ? "action required" : "posture is clean"} />
      </div>

      {/* By Severity */}
      {data.bySeverity.length > 0 && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
            Risk Distribution by Severity
          </h3>
          <div className="flex gap-6">
            {data.bySeverity.map((s) => (
              <div key={s.severity} className="text-center">
                <div className={`text-3xl font-bold ${
                  s.severity === "critical" ? "text-red-400" :
                  s.severity === "high" ? "text-orange-400" :
                  s.severity === "medium" ? "text-amber-400" : "text-green-400"
                }`}>
                  {s.count}
                </div>
                <div className="text-xs text-gray-500 capitalize mt-1">{s.severity}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* By Type */}
      {data.byType.length > 0 && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
            Risk Distribution by Type
          </h3>
          <div className="flex gap-6">
            {data.byType.map((t) => (
              <div key={t.riskType} className="text-center">
                <div className="text-3xl font-bold text-blue-400">{t.count}</div>
                <div className="text-xs text-gray-500 capitalize mt-1">{t.riskType.replace(/_/g, " ")}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Critical/High Security Risks */}
      {data.securityRisks.filter((r) => r.severity === "critical" || r.severity === "high").length > 0 && (
        <CalloutBox type="critical" title="High/Critical Security Concerns">
          <div className="space-y-4">
            {data.securityRisks
              .filter((r) => r.severity === "critical" || r.severity === "high")
              .map((r, idx) => (
                <div key={idx}>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onInitiativeClick?.(r.initiativeId)}
                      className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left"
                    >
                      {r.initiativeName}
                    </button>
                    <StatusBadge status={r.severity} map={severityBadgeStyles} />
                  </div>
                  <p className="text-sm text-gray-400 mt-1">
                    {r.riskType.replace(/_/g, " ")} — {r.description}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Mitigation: {r.mitigationStatus} | Last reviewed: {r.lastReviewed}
                  </p>
                </div>
              ))}
          </div>
        </CalloutBox>
      )}

      {/* Full Table */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg overflow-hidden">
        <div className="p-5 pb-3">
          <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest">
            All Technical & Data Integrity Risks
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-700/50">
                <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Initiative</th>
                <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Severity</th>
                <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Description</th>
                <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Mitigation</th>
                <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Reviewed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {data.securityRisks.map((r, idx) => (
                <tr key={idx} className={`hover:bg-slate-700/20 transition-colors ${
                  r.severity === "critical" ? "bg-red-500/5" : r.severity === "high" ? "bg-orange-500/5" : ""
                }`}>
                  <td className="px-5 py-3">
                    <button onClick={() => onInitiativeClick?.(r.initiativeId)} className="text-gray-300 hover:text-blue-300 transition-colors text-left">
                      {r.initiativeName}
                    </button>
                  </td>
                  <td className="px-3 py-3 text-gray-400 capitalize">{r.riskType.replace(/_/g, " ")}</td>
                  <td className="px-3 py-3"><StatusBadge status={r.severity} map={severityBadgeStyles} /></td>
                  <td className="px-3 py-3 text-gray-400 text-xs max-w-[250px]">{r.description}</td>
                  <td className="px-3 py-3 text-gray-400 capitalize">{r.mitigationStatus}</td>
                  <td className="px-3 py-3 text-gray-500 text-xs">{r.lastReviewed}</td>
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
          {data.gapsExist ? (
            <p>
              <strong className="text-red-400">Address security gaps:</strong>{" "}
              High or critical technical/data risks exist without full mitigation.
              Prioritize a security review for all AI systems processing PHI or
              integrating with clinical workflows. Ensure penetration testing,
              data encryption at rest and in transit, and access logging are in
              place for all production AI tools.
            </p>
          ) : (
            <p>
              Security posture is acceptable. Continue regular vulnerability
              assessments and ensure all AI systems meet HIPAA security
              requirements. Monitor for emerging threats specific to AI/ML
              systems (model extraction, adversarial inputs, data poisoning).
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
