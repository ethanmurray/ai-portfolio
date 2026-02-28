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

const anthropic = new Anthropic();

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

    // 3. Call Claude to generate Python analysis code
    const codeGenResponse = await anthropic.messages.create({
      model: "claude-sonnet-4-20250514",
      max_tokens: 4096,
      system:
        CODE_GENERATION_SYSTEM_PROMPT +
        "\n\nHere is the complete dataset:\n" +
        portfolioData,
      messages: [{ role: "user", content: userPrompt }],
    });

    const codeGenText =
      codeGenResponse.content[0].type === "text"
        ? codeGenResponse.content[0].text
        : "";

    // Parse the JSON response from Claude
    let pythonCode: string;
    let explanation: string;
    try {
      const cleaned = codeGenText
        .replace(/```json\s*/g, "")
        .replace(/```\s*/g, "")
        .trim();
      const parsed = JSON.parse(cleaned);
      pythonCode = parsed.python_code;
      explanation = parsed.explanation;
    } catch {
      pythonCode = codeGenText;
      explanation = "Analysis code generated";
    }

    // 4. Execute in E2B sandbox
    let stdout = "";
    let images: string[] = [];
    let error: string | null = null;

    const sandbox = await Sandbox.create();

    try {
      await sandbox.files.write("/tmp/portfolio.json", portfolioData);
      const execution = await sandbox.runCode(pythonCode);

      stdout = execution.logs.stdout.join("\n");

      const stderr = execution.logs.stderr.join("\n");
      if (execution.error) {
        error = execution.error.name + ": " + execution.error.value;
        if (stderr) error += "\n" + stderr;
      }

      // Collect inline chart images
      if (execution.results) {
        for (const result of execution.results) {
          if (result.png) {
            images.push(result.png);
          }
        }
      }

      // Read any saved chart files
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
              const buffer = Buffer.from(chartBytes);
              images.push(buffer.toString("base64"));
            }
          } catch {
            // Skip unreadable files
          }
        }
      } catch {
        // Skip file-based chart collection on error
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
      model: "claude-sonnet-4-20250514",
      max_tokens: 1024,
      system: narrativeSystemPrompt,
      messages: [{ role: "user", content: narrativePrompt }],
    });

    const narrative =
      narrativeResponse.content[0].type === "text"
        ? narrativeResponse.content[0].text
        : "";

    // 6. Return results
    return NextResponse.json({
      question,
      python_code: pythonCode,
      explanation,
      execution_results: { stdout, images, error },
      narrative,
    });
  } catch (err: unknown) {
    console.error("API error:", err);
    const message =
      err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
