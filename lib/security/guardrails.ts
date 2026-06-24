export class GuardrailError extends Error {
  code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = "GuardrailError";
    this.code = code;
  }
}

const MAX_SCAN_BYTES = 500_000;
const MAX_FILE_COUNT = 50;
const MAX_REPOSITORY_NAME_LENGTH = 120;

const PATH_TRAVERSAL = /(?:^|\/)\.\.(?:\/|$)/;
const DESTRUCTIVE_PATTERNS = [
  /\brm\s+-rf\b/i,
  /\bdrop\s+table\b/i,
  /\btruncate\s+table\b/i,
  /\bformat\s+c:\b/i,
  /\bmkfs\b/i,
];
const UNSAFE_REPO_PATTERNS = [/\.\./, /[<>|]/, /\x00/];

type ScanRequestInput = {
  repositoryName: string;
  codeSample?: string;
  files?: Array<{ path: string; content: string }>;
};

function assertSafePath(path: string, label: string) {
  if (PATH_TRAVERSAL.test(path) || path.startsWith("/etc/") || path.startsWith("/System")) {
    throw new GuardrailError(`${label} contains an unsafe path: ${path}`, "UNSAFE_PATH");
  }
}

function assertPayloadSize(content: string, label: string) {
  if (content.includes("\u0000")) {
    throw new GuardrailError(`${label} contains null bytes.`, "UNSAFE_CONTENT");
  }

  if (content.length > MAX_SCAN_BYTES) {
    throw new GuardrailError(
      `${label} exceeds the ${MAX_SCAN_BYTES} byte scan limit.`,
      "PAYLOAD_TOO_LARGE",
    );
  }
}

export function validateScanRequest(input: ScanRequestInput): void {
  if (input.repositoryName.length > MAX_REPOSITORY_NAME_LENGTH) {
    throw new GuardrailError("Repository name is too long.", "INVALID_REPOSITORY_NAME");
  }

  if (UNSAFE_REPO_PATTERNS.some((pattern) => pattern.test(input.repositoryName))) {
    throw new GuardrailError("Repository name contains unsafe characters.", "UNSAFE_REPOSITORY_NAME");
  }

  const chunks: string[] = [];

  if (input.codeSample) {
    chunks.push(input.codeSample);
  }

  if (input.files) {
    if (input.files.length > MAX_FILE_COUNT) {
      throw new GuardrailError(
        `Scan requests are limited to ${MAX_FILE_COUNT} files.`,
        "TOO_MANY_FILES",
      );
    }

    for (const file of input.files) {
      assertSafePath(file.path, "Uploaded file path");
      assertPayloadSize(file.content, `File ${file.path}`);
      chunks.push(file.content);
    }
  }

  const combined = chunks.join("\n");
  assertPayloadSize(combined, "Scan payload");

  for (const pattern of DESTRUCTIVE_PATTERNS) {
    if (pattern.test(combined) && /\b(run|execute|approve|confirm)\b/i.test(combined)) {
      throw new GuardrailError(
        "Scan request appears to include unapproved destructive instructions.",
        "DESTRUCTIVE_INSTRUCTION",
      );
    }
  }

  const filePathMatches = combined.match(/\/\/\s*(?:file|path)\s*:\s*(.+)$/gim) ?? [];
  for (const match of filePathMatches) {
    const path = match.replace(/^\/\/\s*(?:file|path)\s*:\s*/i, "").trim();
    assertSafePath(path, "Declared file path");
  }
}

const ALLOWED_SCAN_MUTATION_FIELDS = new Set([
  "id",
  "status",
  "currentStage",
  "processedFiles",
]);

export function assertReadOnlyScanMutation(body: Record<string, unknown>) {
  const forbiddenKeys = [
    "deleteFiles",
    "writeFiles",
    "executeCommand",
    "applyPatch",
    "files",
    "codeSample",
    "findings",
    "repositoryName",
  ];

  for (const key of forbiddenKeys) {
    if (key in body) {
      throw new GuardrailError(
        `Destructive or unapproved field "${key}" is blocked by scan guardrails.`,
        "UNAPPROVED_MUTATION",
      );
    }
  }

  const unexpectedKeys = Object.keys(body).filter((key) => !ALLOWED_SCAN_MUTATION_FIELDS.has(key));
  if (unexpectedKeys.length > 0) {
    throw new GuardrailError(
      `Unexpected scan mutation fields: ${unexpectedKeys.join(", ")}`,
      "UNAPPROVED_MUTATION",
    );
  }
}

export function assertDestructiveActionApproved(
  action: string,
  approved: boolean | undefined,
): void {
  if (!approved) {
    throw new GuardrailError(
      `${action} requires explicit approval before it can run.`,
      "APPROVAL_REQUIRED",
    );
  }
}
