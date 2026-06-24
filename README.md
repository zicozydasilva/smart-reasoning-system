# Smart Reasoning System

An AI-powered Next.js project for structured reasoning and automated codebase security analysis.

## Status

Phase 7 complete: background scan workers with Inngest support, inline processor fallback, job status polling, and staged processors.

Phase 6 complete: SQLite persistence with Drizzle for reasoning runs, scan jobs, findings, audit events, and history panels.

Phase 5 complete: live reasoning pipeline with intake, decomposition, solving, critique, synthesis, and `/api/reason`.

Phase 4 complete: LLM provider abstraction with OpenAI adapter, structured responses, retry/timeout handling, and `/api/llm/test`.

Phase 3 complete: Zod schemas, inferred types, validated fixtures, and form input validation.

Phase 2 complete: static prototype with mock reasoning and security scan flows, staged result cards, finding cards, and loading/empty states.

Phase 1 complete: Next.js app shell with navigation, placeholder routes, env handling, and basic loading/error UI.

## Getting Started

```bash
npm install
cp .env.example .env.local
npm run validate:fixtures
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## LLM Test Endpoint

With `OPENAI_API_KEY` set in `.env.local`:

```bash
curl http://localhost:3000/api/llm/test

curl -X POST http://localhost:3000/api/llm/test \
  -H "Content-Type: application/json" \
  -d '{"prompt":"Explain why structured outputs matter for AI apps."}'
```

## Reasoning API

```bash
curl -X POST http://localhost:3000/api/reason \
  -H "Content-Type: application/json" \
  -d '{"input":"Should I learn Next.js or Django first for an AI SaaS MVP?","mode":"decision"}'
```

Persistence uses a local SQLite database at `data/app.db` by default.

## Background Scan Jobs

Scan requests return immediately with a `jobId`, then processors run in the background.

Default mode:

```bash
SCAN_JOB_MODE=inline
```

Inngest mode:

```bash
SCAN_JOB_MODE=inngest
npm run inngest:dev
```

Poll job status:

```bash
curl http://localhost:3000/api/scan/<jobId>/status
```

## Routes

- `/` — Landing page
- `/reason` — Reasoning assistant (Phase 2+)
- `/scan` — Codebase scanner (Phase 8+)
- `/scan/[id]` — Scan result page
- `/evals` — Evaluation dashboard (Phase 9+)

## Documentation

- [Implementation phases](docs/implementation-phases.md)
- [Product roadmap](docs/smart-reasoning-system-roadmap.md)

