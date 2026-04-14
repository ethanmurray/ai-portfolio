import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import questionsJson from "@/data/questions.json";
import type { QuestionsData } from "@/lib/types";

const anthropic = new Anthropic({ maxRetries: 5 });
const data = questionsJson as QuestionsData;

// Build a compact numbered list of all questions for the prompt
function buildQuestionList(): string {
  const lines: string[] = [];
  for (const cat of data.categories) {
    for (const q of cat.questions) {
      lines.push(`${q.id}: ${q.text}`);
    }
  }
  return lines.join("\n");
}

const questionList = buildQuestionList();

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { query } = body;

    if (!query || typeof query !== "string" || query.trim().length < 3) {
      return NextResponse.json(
        { error: "Query must be at least 3 characters" },
        { status: 400 }
      );
    }

    const response = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 512,
      messages: [
        {
          role: "user",
          content: `Given this search query from a healthcare executive: "${query.trim()}"

Which of these questions are most relevant? Return ONLY a JSON array of {id, score} for the top 8 matches, where score is 0-1 relevance. No other text.

${questionList}`,
        },
      ],
    });

    const text =
      response.content[0].type === "text" ? response.content[0].text : "";

    // Parse the JSON array from Claude's response
    let results: { id: string; score: number }[] = [];
    try {
      const cleaned = text
        .replace(/```json\s*/g, "")
        .replace(/```\s*/g, "")
        .trim();
      results = JSON.parse(cleaned);
      if (!Array.isArray(results)) results = [];
    } catch {
      results = [];
    }

    return NextResponse.json({ results });
  } catch (err: unknown) {
    console.error("Search API error:", err);
    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
