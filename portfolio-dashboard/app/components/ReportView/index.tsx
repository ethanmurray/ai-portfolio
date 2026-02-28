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
  onInitiativeClick: (initiativeId: string) => void;
}

export default function ReportView({
  report,
  categories: _categories,
  onBack,
  onCategoryClick,
  onFollowUp,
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
