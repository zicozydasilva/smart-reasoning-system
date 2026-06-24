import { desc, eq } from "drizzle-orm";

import { getDb } from "@/lib/db";
import { reasoningRuns } from "@/lib/db/schema";
import { parseReasoningRun, type ReasoningRun } from "@/lib/reasoning/schemas";

function mapRowToReasoningRun(row: typeof reasoningRuns.$inferSelect): ReasoningRun {
  return parseReasoningRun({
    id: row.id,
    input: row.input,
    mode: row.mode,
    intake: row.intake,
    plan: row.plan,
    subAnswers: row.subAnswers,
    critique: row.critique,
    finalAnswer: row.finalAnswer,
    createdAt: row.createdAt,
  });
}

export async function saveReasoningRun(run: ReasoningRun): Promise<void> {
  const db = getDb();
  const timestamp = new Date().toISOString();

  await db
    .insert(reasoningRuns)
    .values({
      id: run.id,
      input: run.input,
      mode: run.mode,
      intake: run.intake,
      plan: run.plan,
      subAnswers: run.subAnswers,
      critique: run.critique,
      finalAnswer: run.finalAnswer,
      createdAt: run.createdAt,
      updatedAt: timestamp,
    })
    .onConflictDoUpdate({
      target: reasoningRuns.id,
      set: {
        input: run.input,
        mode: run.mode,
        intake: run.intake,
        plan: run.plan,
        subAnswers: run.subAnswers,
        critique: run.critique,
        finalAnswer: run.finalAnswer,
        updatedAt: timestamp,
      },
    });
}

export async function getReasoningRun(id: string): Promise<ReasoningRun | null> {
  const db = getDb();
  const rows = await db
    .select()
    .from(reasoningRuns)
    .where(eq(reasoningRuns.id, id))
    .limit(1);

  const row = rows[0];
  return row ? mapRowToReasoningRun(row) : null;
}

export async function listReasoningRuns(limit = 20): Promise<ReasoningRun[]> {
  const db = getDb();
  const rows = await db
    .select()
    .from(reasoningRuns)
    .orderBy(desc(reasoningRuns.createdAt))
    .limit(limit);

  return rows.map(mapRowToReasoningRun);
}
