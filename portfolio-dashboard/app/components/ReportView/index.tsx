"use client";

import { Suspense } from "react";
import type { ActiveReport, Category } from "@/lib/types";
import Breadcrumb from "./Breadcrumb";
import ReportContent from "./ReportContent";
import ReportActions from "./ReportActions";
import LoadingState from "../common/LoadingState";
import { getCategoryById } from "@/lib/questions";
import { reportRegistry } from "../reports";

interface ReportViewProps {
  report: ActiveReport;
  categories: Category[];
  onBack: () => void;
  onCategoryClick: (categoryId: string) => void;
  onFollowUp: (question: string) => void;
}

export default function ReportView({
  report,
  categories: _categories,
  onBack,
  onCategoryClick,
  onFollowUp,
}: ReportViewProps) {
  // Build breadcrumb segments
  const segments = [];

  if (report.type === "custom") {
    segments.push({ label: "Custom Question" });
    segments.push({
      label:
        report.questionText.length > 80
          ? report.questionText.slice(0, 80) + "..."
          : report.questionText,
    });
  } else {
    const cat = report.categoryId
      ? getCategoryById(report.categoryId)
      : undefined;
    if (cat) {
      segments.push({
        label: cat.short_name,
        onClick: () => onCategoryClick(cat.id),
      });
    }

    const horizonLabels: Record<string, string> = {
      now: "Right Now",
      "6_month": "6 Months",
      "12_month": "12 Months",
      "3_year": "3 Years",
    };
    if (report.horizon) {
      segments.push({
        label: horizonLabels[report.horizon] || report.horizon,
        onClick: onBack,
      });
    }

    if (report.type === "summary") {
      segments.push({ label: "Executive Summary" });
    } else {
      segments.push({
        label:
          report.questionText.length > 70
            ? report.questionText.slice(0, 70) + "..."
            : report.questionText,
      });
    }
  }

  return (
    <div>
      <Breadcrumb segments={segments} />

      {/* Question heading */}
      <h1 className="text-2xl font-semibold text-gray-100 leading-snug mb-2">
        {report.type === "summary"
          ? `${getCategoryById(report.categoryId || "")?.name || "Portfolio"} — Executive Summary`
          : report.questionText}
      </h1>

      {/* Meta */}
      <div className="flex gap-3 text-sm text-gray-500 mb-8">
        {report.categoryId && (
          <span>{getCategoryById(report.categoryId)?.short_name}</span>
        )}
        {report.categoryId && report.horizon && <span>·</span>}
        {report.horizon && (
          <span>
            {
              {
                now: "Right Now",
                "6_month": "6 Months",
                "12_month": "12 Months",
                "3_year": "3 Years",
              }[report.horizon]
            }
          </span>
        )}
      </div>

      {/* Content */}
      {report.type === "canned" && report.questionId ? (
        (() => {
          const entry = reportRegistry[report.questionId];
          if (!entry) return null;
          const CannedComponent = entry.component;
          return (
            <>
              <Suspense fallback={<LoadingState />}>
                <CannedComponent />
              </Suspense>
              <ReportActions
                onFollowUp={onFollowUp}
                onBack={onBack}
                disabled={false}
              />
            </>
          );
        })()
      ) : report.isLoading ? (
        <LoadingState />
      ) : report.result ? (
        <>
          <ReportContent result={report.result} />
          <ReportActions
            onFollowUp={onFollowUp}
            onBack={onBack}
            disabled={report.isLoading}
          />
        </>
      ) : (
        <div className="text-center py-16 text-gray-500">
          <p>Something went wrong. No results to display.</p>
          <button
            onClick={onBack}
            className="mt-4 text-blue-400 hover:text-blue-300 text-sm"
          >
            Back to questions
          </button>
        </div>
      )}
    </div>
  );
}
