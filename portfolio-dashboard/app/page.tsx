"use client";

import { useState, useCallback } from "react";
import { useHistorySync } from "./hooks/useHistorySync";
import type {
  ActiveReport,
  AskResponse,
  Category,
  TimeHorizon,
} from "@/lib/types";
import {
  getCategories,
  getTimeHorizons,
  getQuestionById,
  getCategoryById,
} from "@/lib/questions";
import { buildExecutiveSummaryPrompt } from "@/lib/prompts";
import { getInitiativeDetail } from "@/lib/reports/initiative";
import { reportRegistry } from "./components/reports";
import QuestionLibrary from "./components/QuestionLibrary";
import ReportView from "./components/ReportView";
import CategoryNav from "./components/QuestionLibrary/CategoryNav";
import { ThemeToggle } from "./components/ThemeProvider";

const categories: Category[] = getCategories();
const horizons: TimeHorizon[] = getTimeHorizons();

export default function Home() {
  // Library state
  const [selectedHorizon, setSelectedHorizon] = useState("now");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  // Report state
  const [activeReport, setActiveReport] = useState<ActiveReport | null>(null);

  // Sync view state with browser history (back/forward buttons)
  useHistorySync(activeReport, setActiveReport);

  // API call
  const runReport = useCallback(
    async (
      report: ActiveReport,
      question: string,
      opts?: {
        analysis_hints?: string;
        decision_type?: string;
        horizon?: string;
      }
    ) => {
      setActiveReport({ ...report, isLoading: true });

      try {
        const response = await fetch("/api/ask", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question,
            analysis_hints: opts?.analysis_hints,
            decision_type: opts?.decision_type,
            horizon: opts?.horizon,
          }),
        });

        if (!response.ok) {
          const err = await response.json();
          if (err.error_type === "overloaded") {
            setActiveReport((prev) =>
              prev
                ? {
                    ...prev,
                    isLoading: false,
                    result: {
                      narrative: "",
                      python_code: "",
                      explanation: "",
                      stdout: "",
                      images: [],
                      error: null,
                      isOverloaded: true,
                    },
                  }
                : null
            );
            return;
          }
          throw new Error(err.error || "Request failed");
        }

        const data: AskResponse = await response.json();

        setActiveReport((prev) =>
          prev
            ? {
                ...prev,
                isLoading: false,
                result: {
                  narrative: data.narrative,
                  python_code: data.python_code,
                  explanation: data.explanation,
                  stdout: data.execution_results.stdout,
                  images: data.execution_results.images,
                  error: data.execution_results.error,
                },
              }
            : null
        );
      } catch (err: unknown) {
        const message =
          err instanceof Error ? err.message : "Something went wrong";
        setActiveReport((prev) =>
          prev
            ? {
                ...prev,
                isLoading: false,
                result: {
                  narrative: `Error: ${message}`,
                  python_code: "",
                  explanation: "",
                  stdout: "",
                  images: [],
                  error: message,
                },
              }
            : null
        );
      }
    },
    []
  );

  // Handle pre-built question click
  const handleQuestionClick = useCallback(
    (questionId: string) => {
      const q = getQuestionById(questionId);
      if (!q) return;

      // Check for a canned report first
      if (reportRegistry[questionId]) {
        const report: ActiveReport = {
          type: "canned",
          questionId,
          categoryId: q.category.id,
          questionText: q.text,
          horizon: q.horizon,
          isLoading: false,
        };
        setSelectedCategory(q.category.id);
        setActiveReport(report);
        window.scrollTo(0, 0);
        return;
      }

      // Fall through to live API generation
      const report: ActiveReport = {
        type: "question",
        questionId,
        categoryId: q.category.id,
        questionText: q.text,
        horizon: q.horizon,
        isLoading: true,
      };

      setSelectedCategory(q.category.id);
      window.scrollTo(0, 0);
      runReport(report, q.text, {
        analysis_hints: q.analysis_hints,
        decision_type: q.decision_type,
        horizon: q.horizon,
      });
    },
    [runReport]
  );

  // Handle executive summary click
  const handleSummaryClick = useCallback(
    (categoryId: string) => {
      const cat = getCategoryById(categoryId);
      if (!cat) return;

      const questionsForHorizon = cat.questions.filter(
        (q) => q.horizon === selectedHorizon
      );
      const questionTexts = questionsForHorizon.map((q) => q.text);
      const allHints = questionsForHorizon
        .map((q) => q.analysis_hints)
        .join("\n");

      const prompt = buildExecutiveSummaryPrompt(
        cat.name,
        questionTexts,
        selectedHorizon
      );

      const report: ActiveReport = {
        type: "summary",
        categoryId,
        questionText: `${cat.name} — Executive Summary`,
        horizon: selectedHorizon,
        isLoading: true,
      };

      setSelectedCategory(categoryId);
      runReport(report, prompt, {
        analysis_hints: allHints,
        horizon: selectedHorizon,
      });
    },
    [selectedHorizon, runReport]
  );

  // Handle custom question
  const handleCustomQuestion = useCallback(() => {
    if (!searchQuery.trim()) return;

    const report: ActiveReport = {
      type: "custom",
      customQuestion: searchQuery,
      questionText: searchQuery,
      horizon: selectedHorizon,
      isLoading: true,
    };

    runReport(report, searchQuery, { horizon: selectedHorizon });
  }, [searchQuery, selectedHorizon, runReport]);

  // Handle retry (e.g. after overload error)
  const handleRetry = useCallback(() => {
    if (!activeReport) return;

    // For pre-built questions, pull the original hints
    if (activeReport.questionId) {
      const q = getQuestionById(activeReport.questionId);
      if (q) {
        runReport({ ...activeReport, isLoading: true }, q.text, {
          analysis_hints: q.analysis_hints,
          decision_type: q.decision_type,
          horizon: q.horizon,
        });
        return;
      }
    }

    runReport({ ...activeReport, isLoading: true }, activeReport.questionText, {
      horizon: activeReport.horizon,
    });
  }, [activeReport, runReport]);

  // Handle follow-up question
  const handleFollowUp = useCallback(
    (question: string) => {
      const report: ActiveReport = {
        type: "custom",
        customQuestion: question,
        questionText: question,
        categoryId: activeReport?.categoryId,
        horizon: activeReport?.horizon || selectedHorizon,
        isLoading: true,
      };

      runReport(report, question, {
        horizon: activeReport?.horizon || selectedHorizon,
      });
    },
    [activeReport, selectedHorizon, runReport]
  );

  // Handle initiative drill-down
  const handleInitiativeClick = useCallback(
    (initiativeId: string) => {
      const detail = getInitiativeDetail(initiativeId);
      if (!detail) return;

      const report: ActiveReport = {
        type: "initiative",
        initiativeId,
        questionText: detail.name,
        horizon: selectedHorizon,
        isLoading: false,
        previousReport: activeReport || undefined,
      };
      setActiveReport(report);
      window.scrollTo(0, 0);
    },
    [activeReport, selectedHorizon]
  );

  // Handle back — restore previous report if navigating back from initiative
  const handleBack = useCallback(() => {
    if (activeReport?.previousReport) {
      setActiveReport(activeReport.previousReport);
    } else {
      setActiveReport(null);
    }
    window.scrollTo(0, 0);
  }, [activeReport]);

  // Handle category click from report breadcrumb
  const handleCategoryFromReport = useCallback((categoryId: string) => {
    setActiveReport(null);
    setSelectedCategory(categoryId);
  }, []);

  // Question counts for nav (based on horizon)
  const questionCounts: Record<string, number> = {};
  for (const cat of categories) {
    questionCounts[cat.id] = cat.questions.filter(
      (q) => q.horizon === selectedHorizon
    ).length;
  }

  // Read portfolio as_of date
  const asOf = "Feb 27, 2026"; // Static for now; could read from portfolio.json

  return (
    <div className="min-h-screen bg-slate-950 text-gray-100">
      <div className="max-w-[1400px] mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-baseline justify-between mb-10">
          <div>
            <h1 className="text-lg font-semibold text-gray-300 tracking-wide">
              Cascade AI Portfolio
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-600">
              Data as of {asOf}
            </span>
            <ThemeToggle />
          </div>
        </div>

        {/* Decision prompt + search - only in library view */}
        {!activeReport && (
          <div className="mb-6 flex flex-wrap items-baseline gap-x-6 gap-y-3">
            <h2 className="text-xl font-semibold text-gray-100 tracking-tight whitespace-nowrap">
              What decision are you making today?
            </h2>
          </div>
        )}

        {/* Main content */}
        {activeReport ? (
          /* Report view with persistent left nav */
          <div className="flex gap-8">
            {/* Left nav (persistent) */}
            <div className="w-[210px] shrink-0">
              <CategoryNav
                categories={categories}
                selected={activeReport.categoryId || null}
                onSelect={(id) => {
                  if (id) {
                    handleCategoryFromReport(id);
                  } else {
                    handleBack();
                  }
                }}
                questionCounts={questionCounts}
              />
            </div>

            {/* Report */}
            <div className="flex-1 min-w-0">
              <ReportView
                report={activeReport}
                categories={categories}
                onBack={handleBack}
                onCategoryClick={handleCategoryFromReport}
                onFollowUp={handleFollowUp}
                onRetry={handleRetry}
                onInitiativeClick={handleInitiativeClick}
              />
            </div>
          </div>
        ) : (
          /* Question library */
          <QuestionLibrary
            categories={categories}
            horizons={horizons}
            selectedHorizon={selectedHorizon}
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            onHorizonChange={setSelectedHorizon}
            onCategoryChange={setSelectedCategory}
            onSearchChange={setSearchQuery}
            onQuestionClick={handleQuestionClick}
            onSummaryClick={handleSummaryClick}
            onCustomQuestion={handleCustomQuestion}
            disabled={!!activeReport}
          />
        )}
      </div>
    </div>
  );
}
