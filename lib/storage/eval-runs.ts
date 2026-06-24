import { desc, eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { evalRuns } from "@/lib/db/schema";
import { parseEvalRun, type EvalRun } from "@/lib/evals/schemas";

export type EvalRunSummary = {
  id: string;
  scannerVersion: string;
  promptVersion: string;
  baselineScore: number;
  precision: number;
  recall: number;
  f1Score: number;
  passedCases: number;
  totalCases: number;
  createdAt: string;
};

function mapRunToSummary(run: typeof evalRuns.$inferSelect): EvalRunSummary {
  const parsed = parseEvalRun({
    id: run.id,
    scannerVersion: run.scannerVersion,
    promptVersion: run.promptVersion,
    metrics: run.metrics,
    caseResults: run.caseResults,
    createdAt: run.createdAt,
  });

  return {
    id: parsed.id,
    scannerVersion: parsed.scannerVersion,
    promptVersion: parsed.promptVersion,
    baselineScore: parsed.metrics.baselineScore,
    precision: parsed.metrics.precision,
    recall: parsed.metrics.recall,
    f1Score: parsed.metrics.f1Score,
    passedCases: parsed.caseResults.filter((result) => result.passed).length,
    totalCases: parsed.caseResults.length,
    createdAt: parsed.createdAt,
  };
}

export async function saveEvalRun(run: EvalRun): Promise<void> {
  const db = getDb();

  await db.insert(evalRuns).values({
    id: run.id,
    scannerVersion: run.scannerVersion,
    promptVersion: run.promptVersion,
    metrics: run.metrics,
    caseResults: run.caseResults,
    createdAt: run.createdAt,
  });
}

export async function listEvalRuns(limit = 10): Promise<EvalRunSummary[]> {
  const db = getDb();
  const rows = await db.select().from(evalRuns).orderBy(desc(evalRuns.createdAt)).limit(limit);

  return rows.map(mapRunToSummary);
}

export async function getEvalRun(id: string): Promise<EvalRun | null> {
  const db = getDb();
  const rows = await db.select().from(evalRuns).where(eq(evalRuns.id, id)).limit(1);
  const row = rows[0];

  if (!row) {
    return null;
  }

  return parseEvalRun({
    id: row.id,
    scannerVersion: row.scannerVersion,
    promptVersion: row.promptVersion,
    metrics: row.metrics,
    caseResults: row.caseResults,
    createdAt: row.createdAt,
  });
}

export async function getLatestEvalRun(): Promise<EvalRun | null> {
  const db = getDb();
  const rows = await db.select().from(evalRuns).orderBy(desc(evalRuns.createdAt)).limit(1);
  const row = rows[0];

  if (!row) {
    return null;
  }

  return parseEvalRun({
    id: row.id,
    scannerVersion: row.scannerVersion,
    promptVersion: row.promptVersion,
    metrics: row.metrics,
    caseResults: row.caseResults,
    createdAt: row.createdAt,
  });
}
