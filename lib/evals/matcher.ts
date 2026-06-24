import type { EvalCaseResult, EvalMetrics, ExpectedFinding } from "@/lib/evals/schemas";
import type { PipelineFinding } from "@/lib/jobs/types";

export type ActualFinding = {
  ruleId: string;
  filePath: string;
  title: string;
  confidence: string;
  status: string;
};

export function extractRuleId(idempotencyKey: string, filePath: string): string {
  const suffix = `:${filePath}`;
  const prefix = idempotencyKey.endsWith(suffix)
    ? idempotencyKey.slice(0, idempotencyKey.length - suffix.length)
    : idempotencyKey;

  const firstColon = prefix.indexOf(":");
  const ruleWithLine = firstColon >= 0 ? prefix.slice(firstColon + 1) : prefix;
  const lineDelimiter = ruleWithLine.lastIndexOf(":");

  if (lineDelimiter <= 0) {
    return ruleWithLine;
  }

  const maybeLine = ruleWithLine.slice(lineDelimiter + 1);
  if (/^\d+$/.test(maybeLine)) {
    return ruleWithLine.slice(0, lineDelimiter);
  }

  return ruleWithLine;
}

export function toActualFinding(finding: PipelineFinding): ActualFinding {
  return {
    ruleId: extractRuleId(finding.idempotencyKey, finding.filePath),
    filePath: finding.filePath,
    title: finding.title,
    confidence: finding.confidence,
    status: finding.status,
  };
}

function expectedKey(expected: ExpectedFinding): string {
  return `${expected.ruleId}::${expected.filePath ?? "*"}`;
}

function actualKey(actual: ActualFinding): string {
  return `${actual.ruleId}::${actual.filePath}`;
}

function matchesExpected(actual: ActualFinding, expected: ExpectedFinding): boolean {
  if (actual.ruleId !== expected.ruleId) {
    return false;
  }

  if (expected.filePath && actual.filePath !== expected.filePath) {
    return false;
  }

  if (expected.status && actual.status !== expected.status) {
    return false;
  }

  return true;
}

export function scoreCase(
  caseId: string,
  caseName: string,
  kind: EvalCaseResult["kind"],
  expected: ExpectedFinding[],
  actualFindings: PipelineFinding[],
): EvalCaseResult {
  const actual = actualFindings.map(toActualFinding);
  const matchedExpected = new Set<string>();
  const matchedActual = new Set<string>();

  const truePositives: ExpectedFinding[] = [];

  for (const expectedFinding of expected) {
    const hit = actual.find(
      (actualFinding) =>
        matchesExpected(actualFinding, expectedFinding) &&
        !matchedActual.has(actualKey(actualFinding)),
    );

    if (hit) {
      truePositives.push(expectedFinding);
      matchedExpected.add(expectedKey(expectedFinding));
      matchedActual.add(actualKey(hit));
    }
  }

  const falseNegatives = expected.filter(
    (expectedFinding) => !matchedExpected.has(expectedKey(expectedFinding)),
  );

  const falsePositives = actual
    .filter((actualFinding) => !matchedActual.has(actualKey(actualFinding)))
    .map((actualFinding) => ({
      ruleId: actualFinding.ruleId,
      filePath: actualFinding.filePath,
      title: actualFinding.title,
      confidence: actualFinding.confidence,
    }));

  const passed =
    kind === "safe"
      ? falsePositives.length === 0
      : falseNegatives.length === 0;

  return {
    caseId,
    caseName,
    kind,
    truePositives,
    falsePositives,
    falseNegatives,
    passed,
  };
}

export function aggregateMetrics(caseResults: EvalCaseResult[]): EvalMetrics {
  const truePositives = caseResults.reduce((sum, result) => sum + result.truePositives.length, 0);
  const falsePositives = caseResults.reduce((sum, result) => sum + result.falsePositives.length, 0);
  const falseNegatives = caseResults.reduce((sum, result) => sum + result.falseNegatives.length, 0);

  const precision =
    truePositives + falsePositives === 0 ? 1 : truePositives / (truePositives + falsePositives);
  const recall =
    truePositives + falseNegatives === 0 ? 1 : truePositives / (truePositives + falseNegatives);
  const f1Score =
    precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);

  return {
    truePositives,
    falsePositives,
    falseNegatives,
    precision,
    recall,
    f1Score,
    baselineScore: Math.round(f1Score * 100),
  };
}
