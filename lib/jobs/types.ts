export type ScannedFile = {
  path: string;
  content: string;
  language: string;
};

export type ScanPipelineContext = {
  jobId: string;
  repositoryName: string;
  sourceType: "paste" | "upload" | "github";
  codeSample: string;
  filePath: string;
  files: ScannedFile[];
  framework: string;
  packageManager: string;
  scannedPaths: string[];
  skippedPaths: string[];
  candidateFindings: PipelineFinding[];
  confirmedFindings: PipelineFinding[];
};

export type PipelineFinding = {
  idempotencyKey: string;
  filePath: string;
  title: string;
  description: string;
  category: string;
  severity: "critical" | "high" | "medium" | "low" | "info";
  confidence: "high" | "medium" | "low";
  status: "open" | "needs_review" | "false_positive" | "fixed";
  evidence: string;
  remediation: string;
  ruleId?: string;
  confidenceExplanation?: string;
  processorTrace: string[];
};

export type ProcessorResult<T> = {
  context: ScanPipelineContext;
  output: T;
};
