"use client";

import type { ReportResult } from "@/lib/types";
import CodeBlock from "../common/CodeBlock";

interface ReportContentProps {
  result: ReportResult;
}

export default function ReportContent({ result }: ReportContentProps) {
  return (
    <div className="space-y-6">
      {/* Narrative */}
      <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
        <h2 className="text-xs font-medium text-blue-400 uppercase tracking-widest mb-4">
          Executive Summary
        </h2>
        <div className="text-[17px] leading-relaxed text-gray-200 whitespace-pre-wrap">
          {result.narrative}
        </div>
      </div>

      {/* Analysis Output */}
      {result.stdout && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
          <h2 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
            Analysis Output
          </h2>
          <pre className="text-sm text-gray-300 font-mono whitespace-pre-wrap overflow-x-auto leading-relaxed">
            {result.stdout}
          </pre>
        </div>
      )}

      {/* Charts */}
      {result.images.length > 0 && (
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-6">
          <h2 className="text-xs font-medium text-gray-400 uppercase tracking-widest mb-4">
            Visualizations
          </h2>
          <div className="space-y-6">
            {result.images.map((img, i) => (
              <div key={i} className="flex justify-center">
                <img
                  src={`data:image/png;base64,${img}`}
                  alt={`Chart ${i + 1}`}
                  className="max-w-full rounded-lg"
                  style={{ maxHeight: "500px" }}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Execution Error */}
      {result.error && (
        <div className="bg-amber-900/15 border border-amber-700/40 rounded-lg p-4">
          <h2 className="text-xs font-medium text-amber-400 uppercase tracking-widest mb-2">
            Execution Note
          </h2>
          <pre className="text-xs text-amber-300/80 font-mono whitespace-pre-wrap">
            {result.error}
          </pre>
        </div>
      )}

      {/* Code */}
      <CodeBlock code={result.python_code} explanation={result.explanation} />
    </div>
  );
}
