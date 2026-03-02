"use client";

import { useMemo } from "react";
import { analyzeQ052 } from "@/lib/reports/q052";
import { MetricCard, CalloutBox } from "./shared";

interface Props {
  onInitiativeClick?: (id: string) => void;
}

export default function Q052Report({ onInitiativeClick }: Props) {
  const data = useMemo(() => analyzeQ052(), []);

  return (
    <div className="space-y-8">
      <p className="text-lg text-gray-300 leading-relaxed">
        {data.frictionPoints.length === 0 ? (
          <span className="text-green-400">
            No significant patient friction detected across {data.patientFacing.length} patient-facing
            initiatives.
          </span>
        ) : (
          <>
            <span className="text-red-400">
              {data.frictionPoints.length} patient-facing tool{data.frictionPoints.length === 1 ? "" : "s"} showing
              friction.{" "}
            </span>
            {data.totalPatientsAffected.toLocaleString()} patients affected.
          </>
        )}
      </p>

      <div className="grid grid-cols-4 gap-4">
        <MetricCard label="Patient-Facing" value={`${data.patientFacing.length}`} detail="total initiatives" />
        <MetricCard label="Friction Points" value={`${data.frictionPoints.length}`} detail="tools causing issues" />
        <MetricCard label="Patients Affected" value={data.totalPatientsAffected.toLocaleString()} detail="by friction" />
        <MetricCard label="No Issues" value={`${data.noFriction.length}`} detail="running smoothly" />
      </div>

      {/* Friction Points */}
      {data.frictionPoints.length > 0 && (
        <CalloutBox
          type={data.frictionPoints.some((f) => f.frictionScore >= 50) ? "critical" : "warning"}
          title="Patient Friction Points"
        >
          <div className="space-y-4">
            {data.frictionPoints.map((i) => (
              <div key={i.id}>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => onInitiativeClick?.(i.id)}
                    className="text-sm font-medium text-gray-200 hover:text-blue-300 transition-colors text-left"
                  >
                    {i.name}
                  </button>
                  <span className={`text-xs px-2 py-0.5 rounded ${
                    i.frictionScore >= 50 ? "bg-red-500/15 text-red-400" : "bg-amber-500/15 text-amber-400"
                  }`}>
                    Score: {i.frictionScore}
                  </span>
                </div>
                <p className="text-sm text-gray-400 mt-1">
                  Issues: {i.issues.join(", ")}.
                  Satisfaction: {i.userSatisfaction.toFixed(1)}/5 ({i.satisfactionTrend}).
                  Error rate: {(i.errorRate * 100).toFixed(1)}% ({i.errorTrend}).
                  {i.patientsImpacted.toLocaleString()} patients/year.
                </p>
              </div>
            ))}
          </div>
        </CalloutBox>
      )}

      {/* Friction Details Table */}
      {data.frictionPoints.length > 0 && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg overflow-hidden">
          <div className="p-5 pb-3">
            <h3 className="text-xs font-medium text-gray-400 uppercase tracking-widest">
              Friction Detail
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-700/50">
                  <th className="text-left px-5 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Initiative</th>
                  <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Satisfaction</th>
                  <th className="text-center px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Sat. Trend</th>
                  <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Error Rate</th>
                  <th className="text-center px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Err. Trend</th>
                  <th className="text-right px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Patients</th>
                  <th className="text-left px-3 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">Issues</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/30">
                {data.frictionPoints.map((i) => (
                  <tr key={i.id} className="hover:bg-slate-700/20 transition-colors bg-red-500/5">
                    <td className="px-5 py-3">
                      <button onClick={() => onInitiativeClick?.(i.id)} className="text-gray-300 hover:text-blue-300 transition-colors text-left">
                        {i.name}
                      </button>
                      <div className="text-xs text-gray-600">{i.department}</div>
                    </td>
                    <td className="px-3 py-3 text-right text-gray-400 tabular-nums">{i.userSatisfaction.toFixed(1)}/5</td>
                    <td className="px-3 py-3 text-center">
                      <span className={i.satisfactionTrend === "down" ? "text-red-400" : i.satisfactionTrend === "up" ? "text-green-400" : "text-gray-500"}>
                        {i.satisfactionTrend}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right text-gray-400 tabular-nums">{(i.errorRate * 100).toFixed(1)}%</td>
                    <td className="px-3 py-3 text-center">
                      <span className={i.errorTrend === "up" ? "text-red-400" : i.errorTrend === "down" ? "text-green-400" : "text-gray-500"}>
                        {i.errorTrend}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right text-gray-400 tabular-nums">{i.patientsImpacted.toLocaleString()}</td>
                    <td className="px-3 py-3 text-xs text-amber-400">{i.issues.join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* No Friction */}
      {data.noFriction.length > 0 && (
        <CalloutBox type="positive" title="Operating Smoothly">
          <div className="space-y-2">
            {data.noFriction.slice(0, 5).map((i) => (
              <div key={i.id} className="flex items-baseline justify-between">
                <button onClick={() => onInitiativeClick?.(i.id)} className="text-sm text-gray-300 hover:text-blue-300 transition-colors text-left">
                  {i.name}
                </button>
                <span className="text-sm text-green-400">
                  {i.userSatisfaction.toFixed(1)}/5, {(i.errorRate * 100).toFixed(1)}% error
                </span>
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
          {data.frictionPoints.length > 0 ? (
            <p>
              <strong className="text-red-400">Address patient friction:</strong>{" "}
              {data.frictionPoints.map((i) => i.name).join(", ")}{" "}
              {data.frictionPoints.length === 1 ? "is" : "are"} creating friction
              in the patient journey. Conduct patient experience reviews and
              determine if the issues are related to the AI tool itself, the
              surrounding workflow, or the communication about AI usage.
            </p>
          ) : (
            <p>
              No significant patient friction detected. Continue monitoring
              satisfaction trends and error rates to catch emerging issues early.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
