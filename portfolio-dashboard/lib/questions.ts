import type { QuestionsData, Category, Question, TimeHorizon } from "./types";
import questionsJson from "@/data/questions.json";

const data = questionsJson as QuestionsData;

export function getCategories(): Category[] {
  return data.categories;
}

export function getTimeHorizons(): TimeHorizon[] {
  return data.time_horizons;
}

export function getCategoryById(id: string): Category | undefined {
  return data.categories.find((c) => c.id === id);
}

export function getQuestionById(id: string): (Question & { category: Category }) | undefined {
  for (const cat of data.categories) {
    const q = cat.questions.find((q) => q.id === id);
    if (q) return { ...q, category: cat };
  }
  return undefined;
}

export function getQuestionsForCategory(
  categoryId: string,
  horizon?: string
): Question[] {
  const cat = getCategoryById(categoryId);
  if (!cat) return [];
  if (horizon) return cat.questions.filter((q) => q.horizon === horizon);
  return cat.questions;
}

export function searchQuestions(query: string): (Question & { categoryId: string })[] {
  if (!query.trim()) return [];
  const lower = query.toLowerCase();
  const results: (Question & { categoryId: string })[] = [];

  for (const cat of data.categories) {
    for (const q of cat.questions) {
      const matchesText = q.text.toLowerCase().includes(lower);
      const matchesKeywords = q.intent_keywords.some((k) =>
        k.toLowerCase().includes(lower)
      );
      if (matchesText || matchesKeywords) {
        results.push({ ...q, categoryId: cat.id });
      }
    }
  }
  return results;
}
