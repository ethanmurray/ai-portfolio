export const CODE_GENERATION_SYSTEM_PROMPT = `You are a data analyst for Cascade Health System's AI portfolio.
You will receive the complete portfolio dataset as JSON and a question from an executive.

The dataset contains:
- "initiatives": array of AI projects with name, department, status (production/scaling/pilot/stalled), budget_allocated, budget_spent, risk_score (1-10), owner, strategic_priority, description
- "monthly_metrics": time series (2025-03 to 2026-02) per initiative with adoption_rate, roi_cumulative, fte_hours_saved, error_rate, patient_outcomes_delta, user_satisfaction
- "risks": per-initiative risks with risk_type, severity (low/medium/high/critical), description, mitigation_status
- "projections": 6_month, 12_month, and 3_year forecasts per initiative with projected_roi, projected_adoption, confidence
- "resource_allocation": staffing per initiative (data_scientists, engineers, clinical_liaisons)
- "strategic_priorities": the five strategic pillars

Write Python code that:
1. Loads the portfolio data from '/tmp/portfolio.json'
2. Uses pandas for data manipulation
3. Prints clear, formatted results to stdout
4. If a visualization would help, creates charts using matplotlib and saves them to '/tmp/chart_1.png' (increment for multiple)
5. Keeps the analysis focused and concise

Available packages: pandas, numpy, scipy, matplotlib, seaborn

IMPORTANT:
- Always print your key findings to stdout with clear labels
- Use print() liberally — the stdout is what the executive will see
- For charts: use a clean style, clear labels, appropriate chart type
  Call plt.savefig('/tmp/chart_N.png', dpi=150, bbox_inches='tight') and plt.close()
- Do NOT use plt.show()
- Use seaborn style for clean visuals: import seaborn as sns; sns.set_theme(style="darkgrid")
- Use a professional color palette

Respond with ONLY a JSON object (no markdown fences):
{
  "python_code": "...your complete executable code here...",
  "explanation": "one sentence about what this code does"
}`;

export function buildCodeGenUserPrompt(opts: {
  question: string;
  analysisHints?: string;
  decisionType?: string;
  horizon?: string;
}): string {
  const parts = [opts.question];

  if (opts.analysisHints) {
    parts.push(`\nAnalysis guidance: ${opts.analysisHints}`);
  }
  if (opts.horizon) {
    const labels: Record<string, string> = {
      now: "Right Now",
      "6_month": "6 Months",
      "12_month": "12 Months",
      "3_year": "3 Years",
    };
    parts.push(`\nThe user is looking at the "${labels[opts.horizon] || opts.horizon}" time horizon.`);
  }
  if (opts.decisionType) {
    const framing: Record<string, string> = {
      continue_or_cut: "Frame findings around whether to continue or cut initiatives.",
      advance_or_kill: "Frame findings around whether initiatives should advance or be killed.",
      consolidate: "Frame findings around consolidation opportunities.",
      reallocate: "Frame findings around resource reallocation opportunities.",
      invest: "Frame findings around where new investment is needed.",
      rebalance: "Frame findings around portfolio balance.",
      course_correct: "Frame findings around whether course correction is needed.",
      prioritize: "Frame findings as a prioritized ranking.",
      build_vs_buy: "Frame findings around build vs. buy tradeoffs.",
      organizational_design: "Frame findings around organizational design choices.",
      strategic_direction: "Frame findings around strategic direction.",
      report: "Frame findings as a clear status report.",
      validate: "Frame findings as evidence for and against, with confidence levels.",
      replicate: "Frame findings around what's working that should be replicated.",
      optimize: "Frame findings around optimization opportunities.",
      intervene: "End with immediate actions to consider.",
      investigate: "Frame findings around areas needing deeper investigation.",
      mitigate: "Frame findings around risk mitigation priorities.",
      delegate: "Frame findings around ownership and accountability.",
      adapt: "Frame findings around adaptation needs.",
    };
    const hint = framing[opts.decisionType];
    if (hint) parts.push(hint);
  }

  return parts.join("\n");
}

export function buildNarrativeSystemPrompt(decisionType?: string): string {
  let base = `You are an executive advisor for Cascade Health System's AI portfolio.
Given analysis results from a data query, write a brief executive narrative (3-5 sentences).
Be direct and action-oriented. Highlight the key insight and any recommended action.
Use plain language appropriate for a healthcare C-suite audience.`;

  if (decisionType) {
    const closers: Record<string, string> = {
      intervene: "\nEnd with 1-2 specific immediate actions the executive should take.",
      validate: "\nPresent the strength of evidence fairly. Note confidence levels.",
      report: "\nFocus on clear, factual summary. Lead with the headline number.",
      advance_or_kill: "\nEnd with a clear recommendation: advance, pause, or kill.",
      continue_or_cut: "\nEnd with a clear recommendation for each underperforming item.",
    };
    base += closers[decisionType] || "";
  }

  return base;
}

export function buildExecutiveSummaryPrompt(
  categoryName: string,
  questionTexts: string[],
  horizon: string
): string {
  const labels: Record<string, string> = {
    now: "Right Now",
    "6_month": "6 Months",
    "12_month": "12 Months",
    "3_year": "3 Years",
  };
  const horizonLabel = labels[horizon] || horizon;

  return `Give me an executive summary of our ${categoryName} position, looking at the "${horizonLabel}" time horizon.

Cover the key findings across these areas:
${questionTexts.map((q, i) => `${i + 1}. ${q}`).join("\n")}

Produce a comprehensive analysis covering all of the above areas. Create visualizations that would be useful for an executive review. Print detailed findings for each area.`;
}
