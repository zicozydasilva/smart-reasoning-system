import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

import type { Critique, DecompositionPlan, FinalAnswer, ProblemIntake, SubAnswer } from "@/lib/reasoning/schemas";
import type { ScanSourceType, ScanStage, ScanSummary } from "@/lib/jobs/schemas";
import type { EvalRun } from "@/lib/evals/schemas";

export const reasoningRuns = sqliteTable("reasoning_runs", {
  id: text("id").primaryKey(),
  input: text("input").notNull(),
  mode: text("mode").notNull(),
  intake: text("intake", { mode: "json" }).$type<ProblemIntake>().notNull(),
  plan: text("plan", { mode: "json" }).$type<DecompositionPlan>().notNull(),
  subAnswers: text("sub_answers", { mode: "json" }).$type<SubAnswer[]>().notNull(),
  critique: text("critique", { mode: "json" }).$type<Critique>().notNull(),
  finalAnswer: text("final_answer", { mode: "json" }).$type<FinalAnswer>().notNull(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const scanJobs = sqliteTable("scan_jobs", {
  id: text("id").primaryKey(),
  sourceType: text("source_type").$type<ScanSourceType>().notNull(),
  repositoryName: text("repository_name").notNull(),
  status: text("status").$type<ScanStage>().notNull(),
  currentStage: text("current_stage").$type<ScanStage>().notNull(),
  totalFiles: integer("total_files").notNull(),
  processedFiles: integer("processed_files").notNull(),
  errorMessage: text("error_message"),
  summary: text("summary", { mode: "json" }).$type<ScanSummary>(),
  createdAt: text("created_at").notNull(),
  updatedAt: text("updated_at").notNull(),
});

export const scanFiles = sqliteTable("scan_files", {
  id: text("id").primaryKey(),
  scanJobId: text("scan_job_id")
    .notNull()
    .references(() => scanJobs.id, { onDelete: "cascade" }),
  path: text("path").notNull(),
  language: text("language").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  contentHash: text("content_hash").notNull(),
  riskTags: text("risk_tags", { mode: "json" }).$type<string[]>().notNull(),
  summary: text("summary").notNull(),
  content: text("content"),
});

export const findings = sqliteTable("findings", {
  id: text("id").primaryKey(),
  scanJobId: text("scan_job_id")
    .notNull()
    .references(() => scanJobs.id, { onDelete: "cascade" }),
  filePath: text("file_path").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  severity: text("severity").notNull(),
  confidence: text("confidence").notNull(),
  status: text("status").notNull(),
  evidence: text("evidence").notNull(),
  remediation: text("remediation").notNull(),
  ruleId: text("rule_id"),
  confidenceExplanation: text("confidence_explanation"),
  processorTrace: text("processor_trace", { mode: "json" }).$type<string[]>(),
  createdAt: text("created_at").notNull(),
});

export const auditEvents = sqliteTable("audit_events", {
  id: text("id").primaryKey(),
  scanJobId: text("scan_job_id")
    .notNull()
    .references(() => scanJobs.id, { onDelete: "cascade" }),
  eventType: text("event_type").notNull(),
  agentName: text("agent_name").notNull(),
  inputSummary: text("input_summary").notNull(),
  outputSummary: text("output_summary").notNull(),
  metadata: text("metadata", { mode: "json" }).$type<Record<string, unknown>>(),
  createdAt: text("created_at").notNull(),
});

export const evalRuns = sqliteTable("eval_runs", {
  id: text("id").primaryKey(),
  scannerVersion: text("scanner_version").notNull(),
  promptVersion: text("prompt_version").notNull(),
  metrics: text("metrics", { mode: "json" }).$type<EvalRun["metrics"]>().notNull(),
  caseResults: text("case_results", { mode: "json" }).$type<EvalRun["caseResults"]>().notNull(),
  createdAt: text("created_at").notNull(),
});

export type DbReasoningRun = typeof reasoningRuns.$inferSelect;
export type DbScanJob = typeof scanJobs.$inferSelect;
