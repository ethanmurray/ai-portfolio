"use client";

import { useState } from "react";
import { ChevronRight, ChevronDown, Code2 } from "lucide-react";

interface CodeBlockProps {
  code: string;
  explanation?: string;
}

export default function CodeBlock({ code, explanation }: CodeBlockProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="border border-slate-700/50 rounded-lg overflow-hidden">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-3 px-5 py-3 text-sm text-gray-400 hover:text-gray-300 hover:bg-slate-800/50 transition-colors"
      >
        <Code2 size={16} />
        <span className="font-medium">View analysis code</span>
        <span className="ml-auto">
          {open ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
        </span>
      </button>
      {open && (
        <div className="border-t border-slate-700/50 p-5 bg-slate-950/50">
          {explanation && (
            <p className="text-xs text-gray-500 italic mb-3">{explanation}</p>
          )}
          <pre className="text-xs text-green-400/80 font-mono whitespace-pre-wrap overflow-x-auto leading-relaxed">
            {code}
          </pre>
        </div>
      )}
    </div>
  );
}
