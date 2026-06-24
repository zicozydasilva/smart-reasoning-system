import type { Confidence } from "@/lib/security/schemas";

const CONFIDENCE_EXPLANATIONS: Record<Confidence, string> = {
  high: "Multiple independent signals matched and contextual review did not find mitigating controls.",
  medium: "Pattern matched strongly, but surrounding context may reduce exploitability.",
  low: "Heuristic matched weakly; a human should confirm before acting on this finding.",
};

const RULE_EXPLANATIONS: Record<string, string> = {
  "exposed-secret": "A realistic secret/token pattern was found directly in source or config content.",
  "env-secret-placeholder": "Environment example values look like real credentials instead of obvious placeholders.",
  "missing-auth": "Sensitive route logic was detected without nearby session, role, or auth guard signals.",
  "header-auth-trust": "Identity is read from a client-controlled header instead of a verified server session.",
  "open-redirect": "Redirect destination appears to come from user-controlled request input.",
  "insecure-upload": "Upload handling lacks visible type, size, or storage validation.",
  "command-execution": "Shell execution or dynamic evaluation primitive is present in the scanned code.",
  "sql-injection": "SQL appears to interpolate untrusted input instead of using parameterization.",
  "dependency-risk-script": "package.json defines install-time scripts that can execute arbitrary code.",
  "dependency-risk-unpinned": "Dependency versions are loosely constrained, increasing supply-chain drift risk.",
  "broad-middleware-matcher": "Middleware matcher appears to exclude API routes from auth enforcement.",
};

export function explainConfidence(ruleId: string | undefined, confidence: Confidence): string {
  const ruleExplanation = ruleId ? RULE_EXPLANATIONS[ruleId] : undefined;
  const baseExplanation = CONFIDENCE_EXPLANATIONS[confidence];

  if (!ruleExplanation) {
    return baseExplanation;
  }

  return `${ruleExplanation} ${baseExplanation}`;
}
