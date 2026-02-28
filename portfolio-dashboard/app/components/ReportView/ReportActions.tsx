"use client";

import { useState } from "react";
import { ArrowLeft, MessageSquare, Sparkles } from "lucide-react";

interface ReportActionsProps {
  onFollowUp: (question: string) => void;
  onBack: () => void;
  disabled?: boolean;
}

export default function ReportActions({
  onFollowUp,
  onBack,
  disabled,
}: ReportActionsProps) {
  const [followUp, setFollowUp] = useState("");

  return (
    <div className="border-t border-slate-800 pt-6 mt-8 space-y-4">
      {/* Follow-up input */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <MessageSquare
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            type="text"
            value={followUp}
            onChange={(e) => setFollowUp(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && followUp.trim() && !disabled) {
                onFollowUp(followUp);
                setFollowUp("");
              }
            }}
            placeholder="Ask a follow-up question..."
            className="w-full bg-slate-800/60 border border-slate-700 rounded-lg pl-10 pr-4 py-3 text-gray-200 placeholder-gray-500 focus:outline-none focus:border-blue-500/60 focus:ring-1 focus:ring-blue-500/30 text-sm"
            disabled={disabled}
          />
        </div>
        <button
          onClick={() => {
            if (followUp.trim()) {
              onFollowUp(followUp);
              setFollowUp("");
            }
          }}
          disabled={disabled || !followUp.trim()}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-gray-500 text-white px-4 py-3 rounded-lg text-sm font-medium transition-colors"
        >
          <Sparkles size={14} />
          Ask
        </button>
      </div>

      {/* Back button */}
      <button
        onClick={onBack}
        className="flex items-center gap-2 text-gray-400 hover:text-gray-300 text-sm transition-colors"
      >
        <ArrowLeft size={16} />
        Back to questions
      </button>
    </div>
  );
}
