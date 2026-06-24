import { evalCases } from "@/lib/evals/fixtures";
import { aggregateMetrics, scoreCase } from "@/lib/evals/matcher";
import type { EvalCase, EvalRun } from "@/lib/evals/schemas";
import { runContextualReviewer } from "@/lib/jobs/processors/contextual-reviewer";
import { runRepositoryMapper } from "@/lib/jobs/processors/repository-mapper";
import { runStaticRiskScanner } from "@/lib/jobs/processors/static-risk-scanner";
import type { ScanPipelineContext } from "@/lib/jobs/types";
import { parsePastedFiles } from "@/lib/security/parse-files";
import { SCANNER_VERSION } from "@/lib/security/version";

export const PROMPT_VERSION = "static-rules-v1";

function runCasePipeline(evalCase: EvalCase) {
  const files = parsePastedFiles(evalCase.codeSample);

  let context: ScanPipelineContext = {
    jobId: `eval-${evalCase.id}`,
    repositoryName: evalCase.repositoryName,
    sourceType: "paste",
    codeSample: evalCase.codeSample,
    filePath: files[0]?.path ?? "pasted-sample.ts",
    files,
    framework: "Unknown",
    packageManager: "npm",
    scannedPaths: [],
    skippedPaths: [],
    candidateFindings: [],
    confirmedFindings: [],
  };

  context = runRepositoryMapper(context).context;
  context = runStaticRiskScanner(context).context;
  context = runContextualReviewer(context).context;

  return context.confirmedFindings;
}

export function runEvalSuite(cases: EvalCase[] = evalCases): EvalRun {
  const createdAt = new Date().toISOString();
  const caseResults = cases.map((evalCase) => {
    const findings = runCasePipeline(evalCase);

    return scoreCase(
      evalCase.id,
      evalCase.name,
      evalCase.kind,
      evalCase.expected,
      findings,
    );
  });

  const metrics = aggregateMetrics(caseResults);

  return {
    id: `eval-run-${Date.now()}`,
    scannerVersion: SCANNER_VERSION,
    promptVersion: PROMPT_VERSION,
    metrics,
    caseResults,
    createdAt,
  };
}
