import { evalCaseSchema, type EvalCase } from "@/lib/evals/schemas";
import { parseWithSchema } from "@/lib/validation/parse";

const rawEvalCases = [
  {
    id: "vulnerable-admin-api",
    name: "Admin API without auth",
    description: "Next.js admin route trusts a client header and returns sensitive data.",
    kind: "vulnerable" as const,
    repositoryName: "eval-vulnerable-admin",
    codeSample: `// file: app/api/admin/users/route.ts
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const userId = request.headers.get("x-user-id");
  const users = await db.user.findMany();
  return NextResponse.json({ users, requestedBy: userId });
}`,
    expected: [
      { ruleId: "missing-auth", filePath: "app/api/admin/users/route.ts" },
      { ruleId: "header-auth-trust", filePath: "app/api/admin/users/route.ts" },
    ],
  },
  {
    id: "vulnerable-secrets",
    name: "Exposed secrets in code and env",
    description: "Repository contains realistic API key patterns in source and env files.",
    kind: "vulnerable" as const,
    repositoryName: "eval-vulnerable-secrets",
    codeSample: `// file: lib/config.ts
export const githubToken = "ghp_abcdefghijklmnopqrstuvwxyz123456";

// file: .env.example
OPENAI_API_KEY=sk-proj-abcdefghijklmnopqrstuvwxyz`,
    expected: [
      { ruleId: "exposed-secret", filePath: "lib/config.ts" },
      { ruleId: "env-secret-placeholder", filePath: ".env.example" },
    ],
  },
  {
    id: "vulnerable-command-exec",
    name: "Shell command execution",
    description: "Utility script executes attacker-controlled shell commands.",
    kind: "vulnerable" as const,
    repositoryName: "eval-vulnerable-command",
    codeSample: `// file: scripts/run-task.ts
import { exec } from "child_process";

export function runTask(command: string) {
  exec(command);
}`,
    expected: [{ ruleId: "command-execution", filePath: "scripts/run-task.ts" }],
  },
  {
    id: "vulnerable-sql-injection",
    name: "Unsafe raw SQL query",
    description: "Database helper interpolates user input into a raw SQL string.",
    kind: "vulnerable" as const,
    repositoryName: "eval-vulnerable-sql",
    codeSample: `// file: lib/db.ts
import { prisma } from "./prisma";

export async function getUser(userId: string) {
  return prisma.$queryRawUnsafe(\`SELECT * FROM users WHERE id = \${userId}\`);
}`,
    expected: [{ ruleId: "sql-injection", filePath: "lib/db.ts" }],
  },
  {
    id: "vulnerable-open-redirect",
    name: "User-controlled redirect",
    description: "Route redirects to a URL taken directly from query parameters.",
    kind: "vulnerable" as const,
    repositoryName: "eval-vulnerable-redirect",
    codeSample: `// file: app/redirect/route.ts
import { redirect } from "next/navigation";

export async function GET(request: Request) {
  const destination = new URL(request.url).searchParams.get("url");
  return redirect(destination);
}`,
    expected: [{ ruleId: "open-redirect", filePath: "app/redirect/route.ts" }],
  },
  {
    id: "safe-healthcheck",
    name: "Authenticated health route",
    description: "Protected route with explicit session validation should stay clean.",
    kind: "safe" as const,
    repositoryName: "eval-safe-healthcheck",
    codeSample: `// file: app/api/health/route.ts
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";

export async function GET() {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ ok: true });
}`,
    expected: [],
  },
  {
    id: "suspicious-middleware",
    name: "Broad middleware matcher",
    description: "Middleware excludes API routes from auth enforcement — suspicious but not clearly exploitable alone.",
    kind: "suspicious" as const,
    repositoryName: "eval-suspicious-middleware",
    codeSample: `// file: middleware.ts
import { NextResponse } from "next/server";

export const config = {
  matcher: ["/((?!api|_next|favicon.ico).*)"],
};

export function middleware() {
  return NextResponse.next();
}

// file: app/api/public/ping/route.ts
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ pong: true });
}`,
    expected: [
      {
        ruleId: "broad-middleware-matcher",
        filePath: "middleware.ts",
        status: "needs_review" as const,
      },
      { ruleId: "missing-auth", filePath: "app/api/public/ping/route.ts" },
    ],
  },
] satisfies EvalCase[];

export const evalCases: EvalCase[] = rawEvalCases.map((evalCase) =>
  parseWithSchema(evalCaseSchema, evalCase, `eval case ${evalCase.id}`),
);
