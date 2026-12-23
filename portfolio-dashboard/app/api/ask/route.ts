import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { Sandbox } from "@e2b/code-interpreter";
import { readFileSync } from "fs";
import path from "path";
import {
  CODE_GENERATION_SYSTEM_PROMPT,
  buildCodeGenUserPrompt,
  buildNarrativeSystemPrompt,
} from "@/lib/prompts";

const anthropic = new Anthropic({ maxRetries: 5 });
const MODEL = "claude-sonnet-5-6";
const MAX_RETRIES = 2;

/** Join the text blocks of a response. Thinking blocks can come first, so
 *  blocks are picked by type, not by position. */
function responseText(response: Anthropic.Message): string {
  const text = response.content
    .map((block) => (block.type === "text" ? block.text : ""))
    .join("");
  if (!text.trim()) {
    throw new Error(`Claude returned no text (stop reason: ${response.stop_reason})`);
  }
  return text;
}

/** Extract executable Python from Claude's response, stripping any markdown
 *  fences or JSON wrapper that may have been included. */
function extractPythonCode(raw: string): string {
  // Try 1: If wrapped in JSON, extract python_code field
  try {
    const cleaned = raw
      .replace(/^```json\s*\n?/gm, "")
      .replace(/^```\s*$/gm, "")
      .trim();
    const parsed = JSON.parse(cleaned);
    if (parsed.python_code) return parsed.python_code;
  } catch {
    // Not JSON — continue
  }

  // Try 2: Extract from markdown code block
  const codeBlockMatch = raw.match(/```(?:python)?\s*\n([\s\S]*?)```/);
  if (codeBlockMatch) return codeBlockMatch[1].trim();

  // Try 3: Strip any leading/trailing markdown fences
  return raw
    .replace(/^```\w*\s*\n?/, "")
    .replace(/\n?```\s*$/, "")
    .trim();
}

/** Collect chart images from the sandbox (both inline results and saved files). */
async function collectImages(sandbox: Sandbox, execution: Awaited<ReturnType<Sandbox["runCode"]>>): Promise<string[]> {
  const images: string[] = [];

  // Inline chart images from execution results
  if (execution.results) {
    for (const result of execution.results) {
      if (result.png) images.push(result.png);
    }
  }

  // Read saved chart files
  try {
    const listResult = await sandbox.runCode(
      "import glob; print('\\n'.join(sorted(glob.glob('/tmp/chart_*.png'))))"
    );
    const chartFiles = listResult.logs.stdout
      .join("")
      .trim()
      .split("\n")
      .filter(Boolean);
    for (const chartFile of chartFiles) {
      try {
        const chartBytes = await sandbox.files.read(chartFile);
        if (chartBytes) {
          images.push(Buffer.from(chartBytes).toString("base64"));
        }
      } catch {
        // Skip unreadable files
      }
    }
  } catch {
    // Skip file-based chart collection on error
  }

  return images;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { question, analysis_hints, decision_type, horizon } = body;

    if (!question || typeof question !== "string") {
      return NextResponse.json(
        { error: "Question is required" },
        { status: 400 }
      );
    }

    // 1. Read portfolio data
    const dataPath = path.join(process.cwd(), "data", "portfolio.json");
    const portfolioData = readFileSync(dataPath, "utf-8");

    // 2. Build the user prompt with optional analysis hints
    const userPrompt = buildCodeGenUserPrompt({
      question,
      analysisHints: analysis_hints,
      decisionType: decision_type,
      horizon,
    });

    const systemPrompt =
      CODE_GENERATION_SYSTEM_PROMPT +
      "\n\nHere is the complete dataset:\n" +
      portfolioData;

    // 3. Call Claude to generate Python analysis code
    const codeGenResponse = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 16384,
      output_config: { effort: "medium" },
      system: systemPrompt,
      messages: [{ role: "user", content: userPrompt }],
    });

    const codeGenText = responseText(codeGenResponse);

    let pythonCode = extractPythonCode(codeGenText);

    // 4. Execute in E2B sandbox with retry on failure
    let stdout = "";
    let images: string[] = [];
    let error: string | null = null;

    const sandbox = await Sandbox.create();

    try {
      await sandbox.files.write("/tmp/portfolio.json", portfolioData);

      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        // Clean chart files between retries
        if (attempt > 0) {
          await sandbox.runCode(
            "import glob, os\nfor f in glob.glob('/tmp/chart_*.png'): os.remove(f)"
          );
        }

        const execution = await sandbox.runCode(pythonCode);

        stdout = execution.logs.stdout.join("\n");
        const stderr = execution.logs.stderr.join("\n");

        if (execution.error) {
          error =
            execution.error.name + ": " + execution.error.value;
          if (stderr) error += "\n" + stderr;
        } else {
          error = null;
        }

        // Collect images
        images = await collectImages(sandbox, execution);

        // Success — stop retrying
        if (!execution.error) break;

        // If retries remain, ask Claude to fix the code
        if (attempt < MAX_RETRIES) {
          console.log(
            `Code execution failed (attempt ${attempt + 1}/${MAX_RETRIES + 1}), asking Claude to fix...`
          );

          const fixResponse = await anthropic.messages.create({
            model: MODEL,
            max_tokens: 16384,
            output_config: { effort: "medium" },
            messages: [
              {
                role: "user",
                content: `Fix this Python code that failed with the error below.

Error:
${error}

Code:
${pythonCode}

Return ONLY the corrected Python code. No markdown fences, no explanation. Just executable Python.
The code loads portfolio data from '/tmp/portfolio.json' and saves charts to '/tmp/chart_N.png'.
Available packages: pandas, numpy, scipy, matplotlib, seaborn.
Do not use emoji or unicode symbols in print statements.`,
              },
            ],
          });

          const fixText = responseText(fixResponse);
          pythonCode = extractPythonCode(fixText);
        }
      }
    } finally {
      await sandbox.kill();
    }

    // 5. Call Claude for executive narrative
    const narrativeSystemPrompt = buildNarrativeSystemPrompt(decision_type);
    const narrativePrompt = `Question: ${question}

Python code that was run:
${pythonCode}

Execution output:
${stdout}

${error ? `Errors encountered: ${error}` : ""}

Write a brief executive narrative summarizing these findings.`;

    const narrativeResponse = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 4096,
      output_config: { effort: "low" },
      system: narrativeSystemPrompt,
      messages: [{ role: "user", content: narrativePrompt }],
    });

    const narrative = responseText(narrativeResponse);

    // 6. Return results
    return NextResponse.json({
      question,
      python_code: pythonCode,
      explanation: "Analysis code generated",
      execution_results: { stdout, images, error },
      narrative,
    });
  } catch (err: unknown) {
    console.error("API error:", err);

    // Detect Anthropic API overload (529)
    const isOverloaded =
      err instanceof Anthropic.APIError && err.status === 529;

    if (isOverloaded) {
      return NextResponse.json(
        {
          error:
            "Claude is experiencing high demand right now. Please try again in a few moments.",
          error_type: "overloaded",
        },
        { status: 529 }
      );
    }

    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
