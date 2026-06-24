import { SECURITY_CATEGORIES } from "@/lib/security/categories";
import type { ParsedFile } from "@/lib/security/parse-files";
import type { Confidence, FindingStatus, Severity } from "@/lib/security/schemas";

export type RuleMatch = {
  ruleId: string;
  filePath: string;
  title: string;
  description: string;
  category: string;
  severity: Severity;
  confidence: Confidence;
  status: FindingStatus;
  evidence: string;
  remediation: string;
  lineNumber?: number;
};

type RuleDefinition = {
  id: string;
  category: string;
  title: string;
  description: string;
  severity: Severity;
  confidence: Confidence;
  status: FindingStatus;
  remediation: string;
  test: (line: string, lineNumber: number, file: ParsedFile, allFiles: ParsedFile[]) => string | null;
};

function formatEvidence(filePath: string, lineNumber: number, line: string): string {
  const trimmed = line.trim();
  return `Line ${lineNumber} in ${filePath}: ${trimmed}`;
}

function hasAuthSignals(content: string): boolean {
  const lower = content.toLowerCase();
  return (
    lower.includes("getsession") ||
    lower.includes("getserver session") ||
    lower.includes("auth()") ||
    lower.includes("requireauth") ||
    lower.includes("unauthorized") ||
    lower.includes("forbidden") ||
    lower.includes("verifytoken") ||
    lower.includes("clerk") ||
    lower.includes("nextauth")
  );
}

function isSensitiveRoute(path: string, content: string): boolean {
  const lowerPath = path.toLowerCase();
  const lowerContent = content.toLowerCase();

  return (
    lowerPath.includes("/admin") ||
    lowerPath.includes("/api/") ||
    lowerContent.includes("findmany") ||
    lowerContent.includes("delete(") ||
    lowerContent.includes("update(")
  );
}

const RULES: RuleDefinition[] = [
  {
    id: "exposed-secret",
    category: SECURITY_CATEGORIES.secrets,
    title: "Possible exposed secret or API key",
    description:
      "Source code or config includes a value that resembles a live secret, token, or API key.",
    severity: "high",
    confidence: "high",
    status: "open",
    remediation:
      "Remove secrets from source control, rotate exposed credentials, and load values from a secrets manager or environment variables.",
    test: (line) => {
      const patterns = [
        /\bsk-[a-z0-9]{10,}/i,
        /\bghp_[a-z0-9]{20,}/i,
        /\bxox[baprs]-[a-z0-9-]{10,}/i,
        /\bAKIA[0-9A-Z]{16}\b/,
        /(?:api[_-]?key|secret|password|token)\s*[:=]\s*['"][^'"]{8,}['"]/i,
        /-----BEGIN (?:RSA |EC )?PRIVATE KEY-----/,
      ];

      return patterns.some((pattern) => pattern.test(line)) ? line : null;
    },
  },
  {
    id: "env-secret-placeholder",
    category: SECURITY_CATEGORIES.secrets,
    title: "Realistic secret placeholder in environment file",
    description:
      "An environment example includes a value formatted like a real secret, which encourages unsafe copy-paste.",
    severity: "medium",
    confidence: "medium",
    status: "needs_review",
    remediation:
      "Use obvious dummy placeholders (e.g. your-key-here) and document secret rotation in README.",
    test: (line, _lineNumber, file) => {
      if (!file.path.includes(".env")) {
        return null;
      }

      return /(?:sk-|ghp_|xoxb-|AKIA)[a-z0-9_-]{6,}/i.test(line) ? line : null;
    },
  },
  {
    id: "missing-auth",
    category: SECURITY_CATEGORIES.accessControl,
    title: "Missing authorization check on sensitive route",
    description:
      "A route or handler appears to expose sensitive data or actions without an explicit authentication or authorization guard.",
    severity: "high",
    confidence: "high",
    status: "open",
    remediation:
      "Validate the caller session server-side and enforce role or permission checks before returning or mutating data.",
    test: (line, lineNumber, file, allFiles) => {
      if (!isSensitiveRoute(file.path, file.content)) {
        return null;
      }

      if (hasAuthSignals(file.content)) {
        return null;
      }

      const isHandler =
        /\bexport\s+async\s+function\s+(GET|POST|PUT|PATCH|DELETE)\b/.test(line) ||
        /\bapp\.(get|post|put|patch|delete)\(/.test(line);

      if (!isHandler) {
        return null;
      }

      const middlewareFile = allFiles.find((candidate) => candidate.path.includes("middleware"));
      if (middlewareFile?.content.includes('matcher') && middlewareFile.content.includes("/api")) {
        return `Handler at line ${lineNumber} with no in-file auth; middleware may exclude API routes from protection.`;
      }

      return line;
    },
  },
  {
    id: "header-auth-trust",
    category: SECURITY_CATEGORIES.accessControl,
    title: "Trusting client-controlled identity header",
    description:
      "The handler reads an identity value from a request header without verifying it against a trusted session.",
    severity: "high",
    confidence: "medium",
    status: "needs_review",
    remediation:
      "Derive user identity from a signed session or JWT validated server-side; never trust x-user-id or similar headers alone.",
    test: (line) => {
      return /headers\.get\(\s*['"]x-user-id['"]\s*\)/i.test(line) ? line : null;
    },
  },
  {
    id: "open-redirect",
    category: SECURITY_CATEGORIES.openRedirect,
    title: "Potential unsafe redirect",
    description:
      "Redirect logic may use user-controlled input without strict allowlist validation.",
    severity: "medium",
    confidence: "low",
    status: "needs_review",
    remediation:
      "Validate redirect targets against an allowlist of trusted paths or domains before calling redirect().",
    test: (line, _lineNumber, file) => {
      const hasRedirect = /\bredirect\s*\(/.test(file.content);
      const hasUserInput =
        /searchparams|params\.|request\.|headers\.get|nexturl|req\.query|req\.body/i.test(
          file.content,
        );

      if (!hasRedirect || !hasUserInput) {
        return null;
      }

      return /\bredirect\s*\(/.test(line) ? line : null;
    },
  },
  {
    id: "insecure-upload",
    category: SECURITY_CATEGORIES.fileUpload,
    title: "Insecure file upload handling",
    description:
      "Uploaded files may be accepted without type, size, or storage path validation.",
    severity: "high",
    confidence: "medium",
    status: "needs_review",
    remediation:
      "Validate MIME type and extension against an allowlist, enforce size limits, store outside the web root, and scan uploads.",
    test: (line, _lineNumber, file) => {
      const hasUpload =
        /formdata|multipart|upload|multer|file\./i.test(line) ||
        /formdata|multipart|upload/i.test(file.content);

      if (!hasUpload) {
        return null;
      }

      const hasValidation =
        /mimetype|content-type|allowedtypes|maxsize|filefilter|validate/i.test(file.content);

      if (hasValidation) {
        return null;
      }

      return /formdata\(\)|\.arraybuffer\(\)|writeFile|createWriteStream|mv\(/i.test(line)
        ? line
        : null;
    },
  },
  {
    id: "command-execution",
    category: SECURITY_CATEGORIES.commandExecution,
    title: "Dangerous command execution",
    description:
      "Code invokes shell commands or dynamic evaluation, which can lead to remote code execution if input is attacker-controlled.",
    severity: "critical",
    confidence: "high",
    status: "open",
    remediation:
      "Avoid shell execution with user input; use safe APIs, strict input validation, and sandboxed alternatives.",
    test: (line) => {
      const patterns = [
        /\bexec\s*\(/,
        /\bexecSync\s*\(/,
        /\bspawn\s*\(/,
        /\bchild_process\b/,
        /\beval\s*\(/,
        /\bnew\s+Function\s*\(/,
      ];

      return patterns.some((pattern) => pattern.test(line)) ? line : null;
    },
  },
  {
    id: "sql-injection",
    category: SECURITY_CATEGORIES.sqlInjection,
    title: "Possible SQL injection risk",
    description:
      "Database queries appear to concatenate or interpolate untrusted input into SQL strings.",
    severity: "high",
    confidence: "medium",
    status: "needs_review",
    remediation:
      "Use parameterized queries or an ORM query builder; never interpolate user input into raw SQL.",
    test: (line) => {
      const patterns = [
        /\$queryRawUnsafe/,
        /\$executeRawUnsafe/,
        /query\s*\(\s*[`'"].*\$\{/,
        /SELECT\s+.+\s+FROM\s+.+\s+WHERE\s+.+\$\{/i,
        /db\.query\s*\(\s*[`'"].*\+/i,
      ];

      return patterns.some((pattern) => pattern.test(line)) ? line : null;
    },
  },
  {
    id: "dependency-risk-script",
    category: SECURITY_CATEGORIES.dependencies,
    title: "Risky install or lifecycle script in package manifest",
    description:
      "package.json defines install-time scripts that can execute arbitrary code during dependency installation.",
    severity: "medium",
    confidence: "medium",
    status: "needs_review",
    remediation:
      "Audit install scripts, pin dependency versions, and use npm audit or similar tooling in CI.",
    test: (line, _lineNumber, file) => {
      if (!file.path.endsWith("package.json")) {
        return null;
      }

      return /"(preinstall|postinstall|install)"\s*:/i.test(line) ? line : null;
    },
  },
  {
    id: "dependency-risk-unpinned",
    category: SECURITY_CATEGORIES.dependencies,
    title: "Unpinned or wildcard dependency version",
    description:
      "Dependencies use loose version ranges that make supply-chain drift and vulnerable installs harder to detect.",
    severity: "low",
    confidence: "low",
    status: "needs_review",
    remediation:
      "Pin dependency versions or use lockfiles, and run regular vulnerability scans against your manifest.",
    test: (line, _lineNumber, file) => {
      if (!file.path.endsWith("package.json")) {
        return null;
      }

      return /:\s*["'](?:\*|latest|>=|~| \^0\.)/.test(line) ? line : null;
    },
  },
  {
    id: "broad-middleware-matcher",
    category: SECURITY_CATEGORIES.authentication,
    title: "Middleware matcher may exclude protected routes",
    description:
      "Auth middleware configuration appears to skip API or admin paths, which can leave sensitive endpoints public.",
    severity: "medium",
    confidence: "low",
    status: "needs_review",
    remediation:
      "Narrow public route exceptions and explicitly protect admin and sensitive API paths in middleware.",
    test: (line, _lineNumber, file) => {
      if (!file.path.includes("middleware")) {
        return null;
      }

      return /matcher|config\s*=\s*\{/.test(line) && /api|admin/i.test(file.content) ? line : null;
    },
  },
];

export function runSecurityRules(files: ParsedFile[]): RuleMatch[] {
  const matches: RuleMatch[] = [];
  const seen = new Set<string>();

  for (const file of files) {
    const lines = file.content.split("\n");

    for (const rule of RULES) {
      for (let index = 0; index < lines.length; index += 1) {
        const lineNumber = index + 1;
        const line = lines[index];
        const hit = rule.test(line, lineNumber, file, files);

        if (!hit) {
          continue;
        }

        const dedupeKey = `${rule.id}:${file.path}:${lineNumber}`;
        if (seen.has(dedupeKey)) {
          continue;
        }

        seen.add(dedupeKey);
        matches.push({
          ruleId: rule.id,
          filePath: file.path,
          title: rule.title,
          description: rule.description,
          category: rule.category,
          severity: rule.severity,
          confidence: rule.confidence,
          status: rule.status,
          evidence: formatEvidence(file.path, lineNumber, hit),
          remediation: rule.remediation,
          lineNumber,
        });
      }
    }
  }

  return matches;
}
