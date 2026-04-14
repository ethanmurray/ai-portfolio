// Question library types (from questions.json)
export interface Question {
  id: string;
  horizon: "now" | "6_month" | "12_month" | "3_year";
  text: string;
  intent_keywords: string[];
  decision_type: string;
  analysis_hints: string;
}

export interface Category {
  id: string;
  name: string;
  short_name: string;
  icon: string;
  owners: string[];
  core_tension: string;
  questions: Question[];
}

export interface TimeHorizon {
  id: "now" | "6_month" | "12_month" | "3_year";
  label: string;
  description: string;
}

export interface QuestionsData {
  categories: Category[];
  time_horizons: TimeHorizon[];
}

// Report types
export interface ReportResult {
  narrative: string;
  python_code: string;
  explanation: string;
  stdout: string;
  images: string[];
  error: string | null;
  isOverloaded?: boolean;
}

export interface ActiveReport {
  type: "question" | "summary" | "custom" | "canned" | "initiative";
  questionId?: string;
  categoryId?: string;
  initiativeId?: string;
  customQuestion?: string;
  questionText: string;
  horizon: string;
  isLoading: boolean;
  result?: ReportResult;
  previousReport?: ActiveReport;
}

// Browser history state (lightweight, serializable — no large data like base64 images)
export interface HistoryState {
  type: "home" | "report" | "initiative";
  reportType?: ActiveReport["type"];
  questionId?: string;
  categoryId?: string;
  initiativeId?: string;
  horizon?: string;
  parentState?: Omit<HistoryState, "parentState">;
}

// Search types
export interface SearchResult {
  questionId: string;
  categoryId: string;
  score: number; // 0-1, higher is better
  source: "fuzzy" | "semantic";
}

// API types
export interface AskRequest {
  question: string;
  analysis_hints?: string;
  decision_type?: string;
  horizon?: string;
}

export interface AskResponse {
  question: string;
  python_code: string;
  explanation: string;
  execution_results: {
    stdout: string;
    images: string[];
    error: string | null;
  };
  narrative: string;
}
