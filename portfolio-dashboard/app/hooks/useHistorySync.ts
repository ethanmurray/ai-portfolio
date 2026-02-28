import { useEffect, useRef, useCallback } from "react";
import type { ActiveReport, HistoryState } from "@/lib/types";
import { getQuestionById } from "@/lib/questions";
import { getInitiativeDetail } from "@/lib/reports/initiative";
import { reportRegistry } from "@/app/components/reports";

/** Convert an ActiveReport to a lightweight, serializable history descriptor. */
function toHistoryState(report: ActiveReport | null): HistoryState {
  if (!report) return { type: "home" };

  if (report.type === "initiative") {
    const parentState = report.previousReport
      ? toHistoryState(report.previousReport)
      : undefined;
    return {
      type: "initiative",
      reportType: "initiative",
      initiativeId: report.initiativeId,
      horizon: report.horizon,
      // Only one level of parent (no recursive nesting)
      parentState: parentState
        ? {
            type: parentState.type,
            reportType: parentState.reportType,
            questionId: parentState.questionId,
            categoryId: parentState.categoryId,
            initiativeId: parentState.initiativeId,
            horizon: parentState.horizon,
          }
        : undefined,
    };
  }

  return {
    type: "report",
    reportType: report.type,
    questionId: report.questionId,
    categoryId: report.categoryId,
    horizon: report.horizon,
  };
}

/** Rebuild an ActiveReport from a history state descriptor. Returns null for
 *  states that cannot be restored (e.g. API-generated reports whose results
 *  are no longer in memory). */
function restoreReport(state: HistoryState): ActiveReport | null {
  if (state.type === "home") return null;

  // Canned reports can be fully restored from static data
  if (state.reportType === "canned" && state.questionId) {
    const q = getQuestionById(state.questionId);
    if (!q || !reportRegistry[state.questionId]) return null;
    return {
      type: "canned",
      questionId: state.questionId,
      categoryId: q.category.id,
      questionText: q.text,
      horizon: q.horizon,
      isLoading: false,
    };
  }

  // Initiative views can be restored from static portfolio data
  if (state.reportType === "initiative" && state.initiativeId) {
    const detail = getInitiativeDetail(state.initiativeId);
    if (!detail) return null;
    const previousReport = state.parentState
      ? restoreReport({ ...state.parentState })
      : undefined;
    return {
      type: "initiative",
      initiativeId: state.initiativeId,
      questionText: detail.name,
      horizon: state.horizon || "now",
      isLoading: false,
      previousReport: previousReport || undefined,
    };
  }

  // API-generated reports (question, summary, custom) cannot be restored
  // without re-fetching — fall back to home
  return null;
}

/**
 * Synchronizes React view state with the browser history stack so the
 * browser back/forward buttons trigger in-app navigation instead of
 * leaving the page.
 */
export function useHistorySync(
  activeReport: ActiveReport | null,
  setActiveReport: (report: ActiveReport | null) => void
) {
  // Guards against the popstate handler pushing state back (circular loop)
  const isProgrammaticNav = useRef(false);
  // Track the previous state to avoid duplicate pushState calls
  const prevStateRef = useRef<HistoryState>({ type: "home" });

  // Replace the initial history entry with a tagged "home" state on mount
  useEffect(() => {
    window.history.replaceState({ type: "home" } satisfies HistoryState, "");
  }, []);

  // Push a history entry whenever activeReport changes
  useEffect(() => {
    if (isProgrammaticNav.current) {
      isProgrammaticNav.current = false;
      return;
    }

    const nextState = toHistoryState(activeReport);

    // Skip if the state hasn't meaningfully changed
    if (JSON.stringify(nextState) === JSON.stringify(prevStateRef.current)) {
      return;
    }

    prevStateRef.current = nextState;
    window.history.pushState(nextState, "");
  }, [activeReport]);

  // Listen for browser back/forward (popstate)
  const stableSetActiveReport = useCallback(setActiveReport, [setActiveReport]);

  useEffect(() => {
    function handlePopState(event: PopStateEvent) {
      isProgrammaticNav.current = true;
      const state = event.state as HistoryState | null;

      if (!state || state.type === "home") {
        prevStateRef.current = { type: "home" };
        stableSetActiveReport(null);
      } else {
        const restored = restoreReport(state);
        prevStateRef.current = restored
          ? toHistoryState(restored)
          : { type: "home" };
        stableSetActiveReport(restored);
      }

      window.scrollTo(0, 0);
    }

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [stableSetActiveReport]);
}
