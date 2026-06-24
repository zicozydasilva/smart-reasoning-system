export type ParsedFile = {
  path: string;
  content: string;
  language: string;
};

const FILE_DELIMITER = /^\/\/\s*(?:file|path)\s*:\s*(.+)$/i;
const PATH_COMMENT = /^\/\/\s*(.+\.(?:ts|tsx|js|jsx|mjs|cjs|json|env(?:\.example)?))$/i;

const SKIP_PATH_PREFIXES = ["node_modules/", ".next/", "coverage/", "dist/", "build/"];

function inferLanguage(path: string): string {
  if (path.endsWith(".json")) {
    return "json";
  }

  if (path.endsWith(".tsx")) {
    return "typescript";
  }

  if (path.endsWith(".ts") || path.endsWith(".mts")) {
    return "typescript";
  }

  if (path.endsWith(".jsx")) {
    return "javascript";
  }

  if (path.endsWith(".js") || path.endsWith(".mjs") || path.endsWith(".cjs")) {
    return "javascript";
  }

  if (path.includes(".env")) {
    return "env";
  }

  return "text";
}

function shouldSkipPath(path: string): boolean {
  const normalized = path.replace(/^\.\//, "");
  return SKIP_PATH_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

function parseSingleFile(codeSample: string): ParsedFile[] {
  const lines = codeSample.split("\n");
  const firstLine = lines[0]?.trim() ?? "";
  const pathMatch = firstLine.match(PATH_COMMENT);

  if (pathMatch) {
    const path = pathMatch[1].trim();
    const content = lines.slice(1).join("\n").trim();

    return [
      {
        path,
        content,
        language: inferLanguage(path),
      },
    ];
  }

  return [
    {
      path: "pasted-sample.ts",
      content: codeSample.trim(),
      language: "typescript",
    },
  ];
}

export function parsePastedFiles(codeSample: string): ParsedFile[] {
  const lines = codeSample.split("\n");
  const files: ParsedFile[] = [];
  let currentPath: string | null = null;
  let currentLines: string[] = [];

  function flush() {
    if (!currentPath) {
      return;
    }

    const content = currentLines.join("\n").trim();
    if (content.length === 0 || shouldSkipPath(currentPath)) {
      return;
    }

    files.push({
      path: currentPath.replace(/^\.\//, ""),
      content,
      language: inferLanguage(currentPath),
    });
  }

  for (const line of lines) {
    const delimiterMatch = line.trim().match(FILE_DELIMITER);

    if (delimiterMatch) {
      flush();
      currentPath = delimiterMatch[1].trim();
      currentLines = [];
      continue;
    }

    if (currentPath) {
      currentLines.push(line);
    }
  }

  flush();

  if (files.length === 0) {
    return parseSingleFile(codeSample).filter((file) => !shouldSkipPath(file.path));
  }

  return files;
}
