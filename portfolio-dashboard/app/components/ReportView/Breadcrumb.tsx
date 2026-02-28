"use client";

import { ChevronRight } from "lucide-react";

interface BreadcrumbSegment {
  label: string;
  onClick?: () => void;
}

interface BreadcrumbProps {
  segments: BreadcrumbSegment[];
}

export default function Breadcrumb({ segments }: BreadcrumbProps) {
  return (
    <nav className="flex items-center gap-1.5 text-sm text-gray-500 mb-6 flex-wrap">
      {segments.map((seg, i) => (
        <span key={i} className="flex items-center gap-1.5">
          {i > 0 && <ChevronRight size={14} className="text-gray-600" />}
          {seg.onClick ? (
            <button
              onClick={seg.onClick}
              className="hover:text-gray-300 transition-colors"
            >
              {seg.label}
            </button>
          ) : (
            <span className="text-gray-400 truncate max-w-[400px]">
              {seg.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  );
}
