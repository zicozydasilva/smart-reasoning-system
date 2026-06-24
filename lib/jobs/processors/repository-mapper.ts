import type { ProcessorResult, ScanPipelineContext } from "@/lib/jobs/types";

function detectPackageManager(files: ScanPipelineContext["files"]): string {
  const packageFile = files.find((file) => file.path.endsWith("package.json"));

  if (!packageFile) {
    return "npm";
  }

  if (packageFile.content.includes('"pnpm"')) {
    return "pnpm";
  }

  if (packageFile.content.includes('"yarn"')) {
    return "yarn";
  }

  if (packageFile.content.includes('"bun"')) {
    return "bun";
  }

  return "npm";
}

function detectFramework(files: ScanPipelineContext["files"], repositoryName: string): string {
  const combined = files.map((file) => file.content).join("\n");
  const paths = files.map((file) => file.path).join("\n");
  const repoLower = repositoryName.toLowerCase();

  if (
    combined.includes("NextResponse") ||
    combined.includes("next/server") ||
    paths.includes("app/") ||
    repoLower.includes("next")
  ) {
    return "Next.js App Router";
  }

  if (combined.includes("express(") || combined.includes("from \"express\"")) {
    return "Express";
  }

  if (combined.includes("fastify")) {
    return "Fastify";
  }

  return "Unknown TypeScript/JavaScript";
}

export function runRepositoryMapper(
  context: ScanPipelineContext,
): ProcessorResult<{ framework: string; packageManager: string; scannedPaths: string[] }> {
  const scannedPaths = context.files.map((file) => file.path);
  const framework = detectFramework(context.files, context.repositoryName);
  const packageManager = detectPackageManager(context.files);

  return {
    context: {
      ...context,
      framework,
      packageManager,
      scannedPaths,
      skippedPaths: ["node_modules", ".next", "coverage", "dist", "build"],
    },
    output: {
      framework,
      packageManager,
      scannedPaths,
    },
  };
}
