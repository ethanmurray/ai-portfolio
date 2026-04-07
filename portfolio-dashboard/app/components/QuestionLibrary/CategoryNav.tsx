"use client";

import type { Category } from "@/lib/types";
import {
  Target,
  DollarSign,
  ShieldAlert,
  Users,
  Heart,
  Server,
  LayoutGrid,
} from "lucide-react";
import { useTheme } from "../ThemeProvider";

const iconMap: Record<string, React.ComponentType<{ size?: number }>> = {
  target: Target,
  "dollar-sign": DollarSign,
  "shield-alert": ShieldAlert,
  users: Users,
  heart: Heart,
  server: Server,
};

interface CategoryNavProps {
  categories: Category[];
  selected: string | null;
  onSelect: (id: string | null) => void;
  questionCounts: Record<string, number>;
}

export default function CategoryNav({
  categories,
  selected,
  onSelect,
  questionCounts,
}: CategoryNavProps) {
  const totalCount = Object.values(questionCounts).reduce((a, b) => a + b, 0);
  const { theme } = useTheme();
  const activeText = theme === "dark" ? "text-white" : "text-gray-900";

  return (
    <nav className="space-y-1">
      <button
        onClick={() => onSelect(null)}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
          selected === null
            ? `bg-slate-800 ${activeText} border-l-2 border-blue-500 pl-[10px]`
            : "text-gray-400 hover:bg-slate-800/50 hover:text-gray-300"
        }`}
      >
        <LayoutGrid size={16} />
        <span>All Questions</span>
        <span className="ml-auto text-xs text-gray-500">{totalCount}</span>
      </button>

      <div className="h-px bg-slate-800 my-2" />

      {categories.map((cat) => {
        const Icon = iconMap[cat.icon] || Target;
        const count = questionCounts[cat.id] || 0;
        const isActive = selected === cat.id;

        return (
          <button
            key={cat.id}
            onClick={() => onSelect(isActive ? null : cat.id)}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
              isActive
                ? `bg-slate-800 ${activeText} border-l-2 border-blue-500 pl-[10px] font-medium`
                : "text-gray-400 hover:bg-slate-800/50 hover:text-gray-300"
            }`}
          >
            <Icon size={16} />
            <span className="truncate">{cat.short_name}</span>
            {count > 0 && (
              <span className="ml-auto text-xs text-gray-500">{count}</span>
            )}
          </button>
        );
      })}
    </nav>
  );
}
