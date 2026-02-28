import Fuse from "fuse.js";
import type { Category, Question, SearchResult } from "./types";
import questionsJson from "@/data/questions.json";
import type { QuestionsData } from "./types";

const data = questionsJson as QuestionsData;

// Flatten questions with category metadata for Fuse.js indexing
interface FuseQuestion {
  id: string;
  text: string;
  intent_keywords: string;
  analysis_hints: string;
  decision_type: string;
  category_short_name: string;
  category_core_tension: string;
  categoryId: string;
  horizon: string;
}

function buildFuseDocuments(): FuseQuestion[] {
  const docs: FuseQuestion[] = [];
  for (const cat of data.categories) {
    for (const q of cat.questions) {
      docs.push({
        id: q.id,
        text: q.text,
        intent_keywords: q.intent_keywords.join(" "),
        analysis_hints: q.analysis_hints,
        decision_type: q.decision_type.replace(/_/g, " "),
        category_short_name: cat.short_name,
        category_core_tension: cat.core_tension,
        categoryId: cat.id,
        horizon: q.horizon,
      });
    }
  }
  return docs;
}

const fuseDocuments = buildFuseDocuments();

const fuseIndex = new Fuse(fuseDocuments, {
  keys: [
    { name: "text", weight: 1.0 },
    { name: "intent_keywords", weight: 0.8 },
    { name: "analysis_hints", weight: 0.4 },
    { name: "decision_type", weight: 0.3 },
    { name: "category_short_name", weight: 0.3 },
    { name: "category_core_tension", weight: 0.2 },
  ],
  threshold: 0.4,
  ignoreLocation: true,
  includeScore: true,
});

export function fuzzySearch(query: string): SearchResult[] {
  if (!query.trim()) return [];

  const results = fuseIndex.search(query);

  return results.map((r) => ({
    questionId: r.item.id,
    categoryId: r.item.categoryId,
    score: 1 - (r.score ?? 1), // Fuse score is 0=perfect, invert to 1=best
    source: "fuzzy" as const,
  }));
}

// Helper to look up full question + category data for a search result
export function getQuestionWithCategory(
  questionId: string,
  categories: Category[]
): { question: Question; category: Category } | undefined {
  for (const cat of categories) {
    const q = cat.questions.find((q) => q.id === questionId);
    if (q) return { question: q, category: cat };
  }
  return undefined;
}
