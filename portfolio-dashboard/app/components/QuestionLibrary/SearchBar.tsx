"use client";

import { Search, Sparkles } from "lucide-react";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  onGenerate: () => void;
  disabled?: boolean;
}

export default function SearchBar({
  value,
  onChange,
  onGenerate,
  disabled,
}: SearchBarProps) {
  return (
    <div className="flex gap-3">
      <div className="relative flex-1">
        <Search
          size={18}
          className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
        />
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && value.trim()) onGenerate();
          }}
          placeholder="Search common questions or ask your own..."
          className="w-full bg-slate-800/80 border border-slate-700 rounded-lg pl-11 pr-4 py-3.5 text-gray-100 placeholder-gray-500 focus:outline-none focus:border-blue-500/70 focus:ring-1 focus:ring-blue-500/40 text-base"
          disabled={disabled}
        />
      </div>
      <button
        onClick={onGenerate}
        disabled={disabled || !value.trim()}
        className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700 disabled:text-gray-500 text-white px-5 py-3.5 rounded-lg font-medium transition-colors whitespace-nowrap text-sm"
      >
        <Sparkles size={16} />
        Generate New Report
      </button>
    </div>
  );
}
