"use client";

import { Suspense } from "react";
import type { ActiveReport, Category } from "@/lib/types";
import Breadcrumb from "./Breadcrumb";
import ReportContent from "./ReportContent";
import ReportActions from "./ReportActions";
import LoadingState from "../common/LoadingState";
import InitiativeView from "../InitiativeView";
import { getCategoryById } from "@/lib/questions";
import { reportRegistry } from "../reports";

interface ReportViewProps {
  report: ActiveReport;
  categories: Category[];
  onBack: () => void;
  onCategoryClick: (categoryId: string) => void;
  onFollowUp: (question: string) => void;
  onRetry: () => void;
  onInitiativeClick: (initiativeId: string) => void;
}

export default function ReportView({
  report,
  categories: _categories,
  onBack,
  onCategoryClick,
  onFollowUp,
  onRetry,
  onInitiativeClick,
}: ReportViewProps) {
  // Build breadcrumb segments
  const segments = [];

  if (report.type === "initiative") {
    // For initiative view, show the parent report title as a clickable breadcrumb
    if (report.previousReport) {
      const prev = report.previousReport;
      const prevText =
        prev.questionText.length > 60
          ? prev.questionText.slice(0, 58) + "..."
          : prev.questionText;
      segments.push({ label: prevText, onClick: onBack });
    }
    segments.push({ label: report.questionText });
  } else if (report.type === "custom") {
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
      {report.type !== "initiative" && (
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
      )}

      {/* Content */}
      {report.type === "initiative" && report.initiativeId ? (
        <>
          <div className="mb-8" />
          <InitiativeView initiativeId={report.initiativeId} />
          <div className="mt-8">
            <button
              onClick={onBack}
              className="text-sm text-blue-400 hover:text-blue-300 transition-colors"
            >
              &larr; {report.previousReport ? "Back to report" : "Back to questions"}
            </button>
          </div>
        </>
      ) : report.type === "canned" && report.questionId ? (
        (() => {
          const entry = reportRegistry[report.questionId];
          if (!entry) return null;
          const CannedComponent = entry.component;
          return (
            <>
              <Suspense fallback={<LoadingState />}>
                <CannedComponent onInitiativeClick={onInitiativeClick} />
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
      ) : report.result?.isOverloaded ? (
        <div className="flex flex-col items-center justify-center py-16 gap-6">
          <div className="w-14 h-14 rounded-full bg-amber-500/10 flex items-center justify-center">
            <svg
              className="w-7 h-7 text-amber-400"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z"
              />
            </svg>
          </div>
          <div className="text-center max-w-md">
            <h2 className="text-lg font-semibold text-gray-100 mb-2">
              Claude is temporarily overloaded
            </h2>
            <p className="text-gray-400 text-sm leading-relaxed">
              The AI service is experiencing high demand right now. This usually
              resolves within a few minutes. Your question is fine — it just
              needs to wait for capacity.
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={onRetry}
              className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium rounded-lg transition-colors"
            >
              Try again
            </button>
            <button
              onClick={onBack}
              className="px-5 py-2 bg-slate-700 hover:bg-slate-600 text-gray-300 text-sm font-medium rounded-lg transition-colors"
            >
              Back to questions
            </button>
          </div>
        </div>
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
