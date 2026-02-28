"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import type { Category, TimeHorizon, SearchResult } from "@/lib/types";
import { fuzzySearch } from "@/lib/search";
import SearchBar from "./SearchBar";
import HorizonSelector from "./HorizonSelector";
import CategoryNav from "./CategoryNav";
import QuestionList from "./QuestionList";

interface QuestionLibraryProps {
  categories: Category[];
  horizons: TimeHorizon[];
  selectedHorizon: string;
  selectedCategory: string | null;
  searchQuery: string;
  onHorizonChange: (horizon: string) => void;
  onCategoryChange: (category: string | null) => void;
  onSearchChange: (query: string) => void;
  onQuestionClick: (questionId: string) => void;
  onSummaryClick: (categoryId: string) => void;
  onCustomQuestion: () => void;
  disabled?: boolean;
}

export default function QuestionLibrary({
  categories,
  horizons,
  selectedHorizon,
  selectedCategory,
  searchQuery,
  onHorizonChange,
  onCategoryChange,
  onSearchChange,
  onQuestionClick,
  onSummaryClick,
  onCustomQuestion,
  disabled,
}: QuestionLibraryProps) {
  const [semanticResults, setSemanticResults] = useState<SearchResult[]>([]);
  const [isSemanticLoading, setIsSemanticLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  // Tier 1: Instant fuzzy search via Fuse.js
  const fuzzyResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return fuzzySearch(searchQuery);
  }, [searchQuery]);

  // Tier 2: Debounced semantic search via Claude API
  useEffect(() => {
    // Clear semantic results when query changes
    setSemanticResults([]);
    setIsSemanticLoading(false);

    if (searchQuery.trim().length < 3) return;
    if (fuzzyResults.length >= 5) return; // Fuzzy found enough

    const timer = setTimeout(async () => {
      // Abort any in-flight request
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setIsSemanticLoading(true);
      try {
        const res = await fetch("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query: searchQuery.trim() }),
          signal: controller.signal,
        });

        if (!res.ok) throw new Error("Search failed");

        const data = await res.json();
        const results: { id: string; score: number }[] = data.results || [];

        // Map to SearchResult, looking up categoryId
        const mapped: SearchResult[] = [];
        for (const r of results) {
          // Find the category for this question
          let categoryId = "";
          for (const cat of categories) {
            if (cat.questions.some((q) => q.id === r.id)) {
              categoryId = cat.id;
              break;
            }
          }
          if (categoryId) {
            mapped.push({
              questionId: r.id,
              categoryId,
              score: r.score,
              source: "semantic",
            });
          }
        }

        if (!controller.signal.aborted) {
          setSemanticResults(mapped);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error("Semantic search error:", err);
      } finally {
        if (!controller.signal.aborted) {
          setIsSemanticLoading(false);
        }
      }
    }, 600);

    return () => {
      clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [searchQuery, fuzzyResults.length, categories]);

  // Merge results: fuzzy first, then semantic-only (deduplicated)
  const mergedResults = useMemo(() => {
    if (!searchQuery.trim()) return [];

    const seen = new Set(fuzzyResults.map((r) => r.questionId));
    const semanticOnly = semanticResults.filter(
      (r) => !seen.has(r.questionId)
    );

    return [...fuzzyResults, ...semanticOnly];
  }, [searchQuery, fuzzyResults, semanticResults]);

  // Count questions per category for the current horizon
  const questionCounts: Record<string, number> = {};
  for (const cat of categories) {
    questionCounts[cat.id] = cat.questions.filter(
      (q) => q.horizon === selectedHorizon
    ).length;
  }

  const isSearchActive = searchQuery.trim().length > 0;

  return (
    <>
      {/* Search + horizon in a compact row */}
      <div className="mb-5">
        <SearchBar
          value={searchQuery}
          onChange={onSearchChange}
          onGenerate={onCustomQuestion}
          disabled={disabled}
        />
      </div>
      <div className="mb-6">
        <HorizonSelector
          horizons={horizons}
          selected={selectedHorizon}
          onSelect={onHorizonChange}
        />
      </div>

      {/* Two-column layout */}
      <div className="flex gap-8">
        {/* Left nav */}
        <div className="w-[210px] shrink-0">
          <CategoryNav
            categories={categories}
            selected={selectedCategory}
            onSelect={onCategoryChange}
            questionCounts={questionCounts}
          />
        </div>

        {/* Questions */}
        <div className="flex-1 min-w-0">
          <h2 className="text-sm font-medium text-gray-500 uppercase tracking-widest mb-5">
            {isSearchActive
              ? "Search Results"
              : "Common Questions & Prepared Reports"}
          </h2>
          <QuestionList
            categories={categories}
            horizon={selectedHorizon}
            selectedCategory={selectedCategory}
            searchQuery={searchQuery}
            searchResults={isSearchActive ? mergedResults : undefined}
            isSemanticLoading={isSemanticLoading}
            onQuestionClick={onQuestionClick}
            onSummaryClick={onSummaryClick}
          />
        </div>
      </div>
    </>
  );
}
