const SECRET_PATTERNS: Array<{ pattern: RegExp; replacement: string }> = [
  { pattern: /\bsk-[a-z0-9]{8,}/gi, replacement: "sk-[REDACTED]" },
  { pattern: /\bghp_[a-z0-9]{8,}/gi, replacement: "ghp_[REDACTED]" },
  { pattern: /\bxox[baprs]-[a-z0-9-]{8,}/gi, replacement: "xox[REDACTED]" },
  { pattern: /\bAKIA[0-9A-Z]{8,}\b/g, replacement: "AKIA[REDACTED]" },
  {
    pattern: /((?:api[_-]?key|secret|password|token)\s*[:=]\s*['"])([^'"]{4,})(['"])/gi,
    replacement: "$1[REDACTED]$3",
  },
];

export function redactSecrets(text: string): string {
  return SECRET_PATTERNS.reduce(
    (result, { pattern, replacement }) => result.replace(pattern, replacement),
    text,
  );
}
