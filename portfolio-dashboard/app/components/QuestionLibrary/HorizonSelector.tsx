"use client";

import type { TimeHorizon } from "@/lib/types";

interface HorizonSelectorProps {
  horizons: TimeHorizon[];
  selected: string;
  onSelect: (id: string) => void;
}

export default function HorizonSelector({
  horizons,
  selected,
  onSelect,
}: HorizonSelectorProps) {
  return (
    <div className="flex gap-2">
      {horizons.map((h) => (
        <button
          key={h.id}
          onClick={() => onSelect(h.id)}
          title={h.description}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            selected === h.id
              ? "bg-blue-600 text-white"
              : "bg-slate-800 text-gray-400 hover:bg-slate-700 hover:text-gray-300 border border-slate-700"
          }`}
        >
          {h.label}
        </button>
      ))}
    </div>
  );
}
