import { SECURITY_CATEGORIES } from "@/lib/security/categories";
import { explainConfidence } from "@/lib/security/confidence";
import type { PipelineFinding, ProcessorResult, ScanPipelineContext } from "@/lib/jobs/types";

function hasMiddlewareApiExclusion(files: ScanPipelineContext["files"]): boolean {
  const middleware = files.find((file) => file.path.includes("middleware"));
  return Boolean(middleware?.content.includes("/api"));
}

function adjustFinding(
  finding: PipelineFinding,
  context: ScanPipelineContext,
): PipelineFinding {
  const processorTrace = [...finding.processorTrace, "Contextual Reviewer"];

  if (finding.confidence === "low") {
    return {
      ...finding,
      status: "needs_review",
      processorTrace,
      confidenceExplanation: explainConfidence(finding.ruleId, finding.confidence),
    };
  }

  if (
    finding.category === SECURITY_CATEGORIES.accessControl &&
    hasMiddlewareApiExclusion(context.files) &&
    finding.filePath.includes("/api/")
  ) {
    return {
      ...finding,
      confidence: "high",
      status: "open",
      description: `${finding.description} Middleware configuration may leave this API route unprotected.`,
      processorTrace,
      confidenceExplanation: explainConfidence(finding.ruleId, "high"),
    };
  }

  if (finding.category === SECURITY_CATEGORIES.secrets && finding.evidence.includes("sk-")) {
    return {
      ...finding,
      confidence: "high",
      severity: "high",
      status: "open",
      processorTrace,
      confidenceExplanation: explainConfidence(finding.ruleId, "high"),
    };
  }

  return {
    ...finding,
    processorTrace,
    confidenceExplanation: explainConfidence(finding.ruleId, finding.confidence),
  };
}

export function runContextualReviewer(
  context: ScanPipelineContext,
): ProcessorResult<{ confirmed: ScanPipelineContext["confirmedFindings"] }> {
  const deduped = new Map<string, PipelineFinding>();

  for (const finding of context.candidateFindings) {
    const key = `${finding.category}:${finding.filePath}:${finding.title}`;
    const existing = deduped.get(key);

    if (!existing || finding.confidence === "high") {
      deduped.set(key, adjustFinding(finding, context));
    }
  }

  const confirmed = [...deduped.values()].sort((left, right) => {
    const severityOrder = { critical: 0, high: 1, medium: 2, low: 3, info: 4 };
    return severityOrder[left.severity] - severityOrder[right.severity];
  });

  return {
    context: {
      ...context,
      confirmedFindings: confirmed,
    },
    output: { confirmed },
  };
}
