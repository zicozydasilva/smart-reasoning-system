import {
  parseScanInput,
  parseScanJob,
  parseScanReport,
  type ScanReport,
  type ScanSourceType,
} from "@/lib/jobs/schemas";

export const scanExampleCode = `// file: app/api/admin/users/route.ts
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const userId = request.headers.get("x-user-id");
  const users = await db.user.findMany();
  return NextResponse.json({ users, requestedBy: userId });
}

// file: middleware.ts
import { NextResponse } from "next/server";

export const config = {
  matcher: ["/((?!api|_next|favicon.ico).*)"],
};

export function middleware() {
  return NextResponse.next();
}

// file: .env.example
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxxxxx
DATABASE_URL=postgres://localhost:5432/app`;

export const scanExamplePrompts = [
  "nextjs-api-sample",
  "Paste an API route and check for missing auth checks.",
  "Scan a small Next.js repo for exposed secrets and insecure handlers.",
];

const fixtureTimestamp = "2026-06-14T12:00:00.000Z";

const rawScanReport = {
  id: "scan-demo-001",
  repositoryName: "nextjs-api-sample",
  sourceType: "paste" as const,
  status: "completed" as const,
  currentStage: "completed" as const,
  totalFiles: 14,
  processedFiles: 14,
  createdAt: fixtureTimestamp,
  summary: {
    framework: "Next.js App Router",
    packageManager: "npm",
    scannedPaths: [
      "app/api/admin/users/route.ts",
      "middleware.ts",
      "lib/auth.ts",
      "lib/db.ts",
      ".env.example",
    ],
    skippedPaths: ["node_modules", ".next", "coverage"],
    riskOverview:
      "The sample contains one high-confidence authorization issue and one medium-confidence secret-handling concern.",
  },
  findings: [
    {
      id: "finding-1",
      filePath: "app/api/admin/users/route.ts",
      title: "Missing authorization check on admin route",
      description:
        "The route returns all users without verifying that the caller is an authenticated admin.",
      category: "Broken Access Control",
      severity: "high" as const,
      confidence: "high" as const,
      status: "open" as const,
      evidence:
        'Line 4 in app/api/admin/users/route.ts: const userId = request.headers.get("x-user-id");',
      remediation:
        "Require server-side session validation, verify admin role in middleware or route handler, and reject unauthenticated requests with 401/403.",
    },
    {
      id: "finding-2",
      filePath: ".env.example",
      title: "Realistic secret placeholder in environment file",
      description:
        "An environment example includes a value formatted like a real secret, which encourages unsafe copy-paste.",
      category: "Secrets Management",
      severity: "medium" as const,
      confidence: "medium" as const,
      status: "needs_review" as const,
      evidence: "Line 1 in .env.example: OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxxxxx",
      remediation:
        "Use obvious dummy placeholders (e.g. your-key-here) and document secret rotation in README.",
    },
    {
      id: "finding-3",
      filePath: "middleware.ts",
      title: "Middleware matcher may exclude protected routes",
      description:
        "Auth middleware configuration appears to skip API or admin paths, which can leave sensitive endpoints public.",
      category: "Authentication",
      severity: "medium" as const,
      confidence: "low" as const,
      status: "needs_review" as const,
      evidence:
        'Line 4 in middleware.ts: matcher: ["/((?!api|_next|favicon.ico).*)"],',
      remediation:
        "Narrow public route exceptions and explicitly protect admin and sensitive API paths in middleware.",
    },
  ],
  auditEvents: [
    {
      id: "audit-1",
      eventType: "repository.mapped",
      agentName: "Repository Mapper",
      inputSummary: "Indexed 14 files in pasted Next.js sample.",
      outputSummary: "Detected App Router API handlers, middleware, and env example.",
      createdAt: fixtureTimestamp,
    },
    {
      id: "audit-2",
      eventType: "finding.confirmed",
      agentName: "Contextual Reviewer",
      inputSummary: "Reviewed candidate access-control issue in admin route.",
      outputSummary: "Confirmed high-confidence authorization gap.",
      createdAt: fixtureTimestamp,
    },
    {
      id: "audit-3",
      eventType: "report.generated",
      agentName: "Report Generator",
      inputSummary: "Compiled 3 findings with severity and remediation notes.",
      outputSummary: "Final report ready with 1 high, 2 medium/low-confidence findings.",
      createdAt: fixtureTimestamp,
    },
  ],
};

export const mockScanReport = parseScanReport(rawScanReport);

export const mockScanJobFixture = parseScanJob({
  id: mockScanReport.id,
  sourceType: mockScanReport.sourceType,
  repositoryName: mockScanReport.repositoryName,
  status: mockScanReport.status,
  currentStage: mockScanReport.currentStage,
  totalFiles: mockScanReport.totalFiles,
  processedFiles: mockScanReport.processedFiles,
  errorMessage: null,
  createdAt: mockScanReport.createdAt,
  updatedAt: mockScanReport.createdAt,
});

export function createMockScanReport(
  repositoryName: string,
  sourceType: ScanSourceType = "paste",
): ScanReport {
  const createdAt = new Date().toISOString();

  return parseScanReport({
    ...rawScanReport,
    id: `scan-${Date.now()}`,
    repositoryName,
    sourceType,
    createdAt,
    auditEvents: rawScanReport.auditEvents.map((event, index) => ({
      ...event,
      id: `audit-${index + 1}-${Date.now()}`,
      createdAt,
    })),
  });
}

export function createValidatedScanInput(
  repositoryName: string,
  codeSample: string,
  sourceType: ScanSourceType = "paste",
) {
  return parseScanInput({ repositoryName, codeSample, sourceType });
}
