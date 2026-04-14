# Cascade AI Portfolio Dashboard

An executive decision-support tool that lets leadership ask natural-language questions about the AI initiative portfolio. Claude generates and executes Python analysis code on the fly, returning charts, tables, and executive narratives.

**Live:** https://portfolio-dashboard-theta-lovat.vercel.app/

## Architecture

```
Browser (Next.js React app)
  |
  |  POST /api/ask   { question, analysis_hints?, decision_type?, horizon? }
  v
Vercel Serverless Function (app/api/ask/route.ts)
  |
  |-- 1. Claude (Anthropic API) generates Python analysis code
  |-- 2. E2B sandbox executes the Python code (pandas, matplotlib, etc.)
  |-- 3. If execution fails, Claude fixes the code (up to 2 retries)
  |-- 4. Claude writes an executive narrative from the results
  |
  v
Response: { narrative, python_code, execution_results: { stdout, images }, error }
```

### Key services

| Service | What it does | Dashboard |
|---------|-------------|-----------|
| **Anthropic API** (Claude Sonnet) | Generates analysis code and executive narratives | https://console.anthropic.com/ |
| **E2B** (Code Interpreter) | Cloud sandboxes for running Claude-generated Python safely | https://e2b.dev/dashboard |
| **Vercel** | Hosts the Next.js app and serverless API routes | https://vercel.com/dashboard |

### Search endpoint

`POST /api/search` uses Claude Haiku for semantic question matching against the pre-built question library.

## Environment variables

Set these in [Vercel project settings](https://vercel.com/docs/environment-variables) (not in `.env` for production):

| Variable | Source |
|----------|--------|
| `ANTHROPIC_API_KEY` | https://console.anthropic.com/settings/keys |
| `E2B_API_KEY` | https://e2b.dev/dashboard |

The Anthropic and E2B SDKs read these automatically from `process.env`.

## Local development

```bash
cd portfolio-dashboard
cp .env.example .env.local   # add your ANTHROPIC_API_KEY and E2B_API_KEY
npm install
npm run dev                  # http://localhost:3000
```

## Data

Portfolio data lives in `data/portfolio.json` (50 initiatives). Pre-built questions and categories are in `data/questions.json`. Canned reports for the "Right Now" horizon are in `app/components/reports/`.

## Error handling

- **529 Overloaded:** The Anthropic SDK retries up to 5 times with exponential backoff. If all retries fail, the UI shows a friendly "Claude is temporarily overloaded" page with a retry button.
- **Code execution failures:** Claude attempts to fix its own code up to 2 times before returning the error.
