"use client";

import type { Category, Question, SearchResult } from "@/lib/types";
import {
  Target,
  DollarSign,
  ShieldAlert,
  Users,
  Heart,
  Server,
  FileBarChart,
  Sparkles,
  Loader2,
} from "lucide-react";

const iconMap: Record<string, React.ComponentType<{ size?: number; className?: string }>> = {
  target: Target,
  "dollar-sign": DollarSign,
  "shield-alert": ShieldAlert,
  users: Users,
  heart: Heart,
  server: Server,
};

const horizonLabels: Record<string, string> = {
  now: "Right Now",
  "6_month": "6 Months",
  "12_month": "12 Months",
  "3_year": "3 Years",
};

interface QuestionListProps {
  categories: Category[];
  horizon: string;
  selectedCategory: string | null;
  searchQuery: string;
  searchResults?: SearchResult[];
  isSemanticLoading?: boolean;
  onQuestionClick: (questionId: string) => void;
  onSummaryClick: (categoryId: string) => void;
}

// Helper to look up question + category
function findQuestion(
  questionId: string,
  categories: Category[]
): { question: Question; category: Category } | undefined {
  for (const cat of categories) {
    const q = cat.questions.find((q) => q.id === questionId);
    if (q) return { question: q, category: cat };
  }
  return undefined;
}

export default function QuestionList({
  categories,
  horizon,
  selectedCategory,
  searchQuery,
  searchResults,
  isSemanticLoading,
  onQuestionClick,
  onSummaryClick,
}: QuestionListProps) {
  // If smart search results are provided, render flat ranked list
  if (searchResults && searchResults.length > 0) {
    return (
      <div className="space-y-2">
        {searchResults.map((result) => {
          const found = findQuestion(result.questionId, categories);
          if (!found) return null;
          const { question, category } = found;
          const isSemantic = result.source === "semantic";

          return (
            <button
              key={question.id}
              onClick={() => onQuestionClick(question.id)}
              className={`group w-full text-left px-5 py-4 rounded-lg border transition-all ${
                isSemantic
                  ? "border-blue-500/20 bg-blue-500/5 hover:border-blue-500/40 hover:bg-blue-500/10"
                  : "border-slate-800 hover:border-slate-700 hover:bg-slate-800/60"
              }`}
            >
              <div className="flex items-start gap-3">
                <FileBarChart
                  size={16}
                  className="text-slate-600 group-hover:text-blue-400/70 mt-1 shrink-0 transition-colors"
                />
                <div className="flex-1 min-w-0">
                  <span className="text-[17px] leading-relaxed text-gray-300 group-hover:text-gray-100 transition-colors">
                    {question.text}
                  </span>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-800 text-gray-400">
                      {category.short_name}
                    </span>
                    <span className="text-xs text-gray-600">
                      {horizonLabels[question.horizon] || question.horizon}
                    </span>
                    {isSemantic && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-500/15 text-blue-400">
                        <Sparkles size={10} />
                        semantic match
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </button>
          );
        })}
        {isSemanticLoading && (
          <div className="flex items-center gap-2 px-5 py-3 text-sm text-gray-500">
            <Loader2 size={14} className="animate-spin" />
            Finding more matches...
          </div>
        )}
      </div>
    );
  }

  // If search is active but no results, show loading or empty state
  if (searchQuery.trim()) {
    if (isSemanticLoading) {
      return (
        <div className="flex items-center gap-2 py-16 justify-center text-gray-500">
          <Loader2 size={18} className="animate-spin" />
          <p className="text-lg">Searching...</p>
        </div>
      );
    }

    return (
      <div className="text-center py-16 text-gray-500">
        <p className="text-lg">No matching questions found</p>
        <p className="text-sm mt-2">
          Try a different search term, or type your own question above and press Enter
        </p>
      </div>
    );
  }

  // Default: category-grouped view (no search active)
  const filtered = selectedCategory
    ? categories.filter((c) => c.id === selectedCategory)
    : categories;

  const categoriesWithQuestions = filtered
    .map((cat) => ({
      ...cat,
      questions: cat.questions.filter((q) => q.horizon === horizon),
    }))
    .filter((cat) => cat.questions.length > 0);

  if (categoriesWithQuestions.length === 0) {
    return (
      <div className="text-center py-16 text-gray-500">
        <p className="text-lg">No questions for this time horizon</p>
        <p className="text-sm mt-2">
          Try a different time horizon or category
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {categoriesWithQuestions.map((cat) => {
        const Icon = iconMap[cat.icon] || Target;
        return (
          <div key={cat.id}>
            {/* Category header + Executive Summary button */}
            <div className="flex items-center gap-4 mb-4">
              <div className="flex items-center gap-2.5">
                <Icon size={20} className="text-blue-400" />
                <h3 className="text-lg font-semibold text-gray-200">
                  {cat.short_name}
                </h3>
              </div>
              <button
                onClick={() => onSummaryClick(cat.id)}
                className="group flex items-center gap-2 px-3.5 py-1.5 rounded-md border border-slate-700 hover:border-blue-500/50 hover:bg-blue-500/10 transition-all text-gray-400 hover:text-blue-300"
              >
                <FileBarChart size={15} className="shrink-0" />
                <span className="text-base font-medium">Executive Summary</span>
              </button>
            </div>

            {/* Questions */}
            <div className="space-y-2 ml-1">
              {cat.questions.map((q: Question) => (
                <button
                  key={q.id}
                  onClick={() => onQuestionClick(q.id)}
                  className="group w-full text-left px-5 py-4 rounded-lg border border-slate-800 hover:border-slate-700 hover:bg-slate-800/60 transition-all"
                >
                  <div className="flex items-start gap-3">
                    <FileBarChart
                      size={16}
                      className="text-slate-600 group-hover:text-blue-400/70 mt-1 shrink-0 transition-colors"
                    />
                    <span className="text-[17px] leading-relaxed text-gray-300 group-hover:text-gray-100 transition-colors">
                      {q.text}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
