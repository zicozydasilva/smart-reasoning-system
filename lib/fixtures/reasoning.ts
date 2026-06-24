import {
  parseReasoningRun,
  parseReasoningRunInput,
  type ReasoningMode,
  type ReasoningRun,
} from "@/lib/reasoning/schemas";

export const reasoningExamplePromptList: Record<ReasoningMode, string[]> = {
  general: [
    "Should I learn Next.js or Django first if I want to build AI SaaS products?",
    "How do I plan a 30-day roadmap for learning AI app development?",
  ],
  technical: [
    "My Next.js API route works locally but fails on Vercel. How should I debug it?",
    "Why does my LLM app return inconsistent JSON responses?",
  ],
  decision: [
    "Should I build a browser extension or web app first for my productivity tool?",
    "Should I use Supabase or Firebase for my MVP?",
  ],
  learning: [
    "Explain transformers to me as someone who understands basic Python.",
    "Explain how chain-of-thought prompting works in simple terms.",
  ],
  security: [
    "Analyze whether my API design has authentication gaps before I ship to production.",
    "What should I check first in a Next.js repo before deployment?",
  ],
};

function buildMockReasoningRun(input: string, mode: ReasoningMode): ReasoningRun {
  return parseReasoningRun({
    id: `reason-${Date.now()}`,
    input,
    mode,
    createdAt: new Date().toISOString(),
    intake: {
      restatedProblem: input,
      domain: mode === "security" ? "Application Security" : "Software Engineering",
      userIntent: "Understand the problem clearly and get an actionable answer.",
      constraints: [
        "MVP scope should stay practical.",
        "Recommendations should be explainable.",
      ],
      missingInformation: [
        "Exact production environment details.",
        "Team size and maintenance capacity.",
      ],
      assumptions: [
        "The user wants a portfolio-quality implementation path.",
        "The solution should favor incremental delivery.",
      ],
    },
    plan: {
      subproblems: [
        {
          id: "sp-1",
          title: "Clarify the core decision",
          description: "Identify what the user is really trying to optimize for.",
          whyItMatters: "Prevents solving the wrong problem.",
          dependsOn: [],
        },
        {
          id: "sp-2",
          title: "Evaluate trade-offs",
          description: "Compare the main options against speed, risk, and learning value.",
          whyItMatters: "Makes the recommendation defensible.",
          dependsOn: ["sp-1"],
        },
        {
          id: "sp-3",
          title: "Define the next concrete steps",
          description: "Turn the recommendation into a short execution plan.",
          whyItMatters: "The answer should be useful immediately.",
          dependsOn: ["sp-2"],
        },
      ],
    },
    subAnswers: [
      {
        subproblemId: "sp-1",
        answer:
          "The core decision is not which tool is best in general, but which path gets you to a credible AI product fastest with the skills you want to demonstrate.",
        reasoningSummary:
          "The input mixes learning goals, product goals, and deployment concerns.",
        confidence: "high",
        uncertainty: ["Long-term scaling requirements are not specified."],
      },
      {
        subproblemId: "sp-2",
        answer:
          "Next.js is the better first choice if the priority is shipping a modern AI web app quickly, while Django is stronger when backend structure and admin workflows matter more early on.",
        reasoningSummary:
          "For a portfolio/demo AI SaaS, frontend plus API routes plus deployment speed favors Next.js.",
        confidence: "medium",
        uncertainty: ["If the product is API-heavy with complex auth rules, Django may catch up quickly."],
      },
      {
        subproblemId: "sp-3",
        answer:
          "Start with Next.js, build one end-to-end feature, then add structured reasoning and a background scan workflow before expanding scope.",
        reasoningSummary:
          "A narrow shipped demo beats a broad unfinished architecture.",
        confidence: "high",
        uncertainty: [],
      },
    ],
    critique: {
      gaps: [
        "The answer does not yet account for the user's current skill level in backend development.",
      ],
      contradictions: [],
      weakClaims: [
        "Saying Next.js is always better would be too strong without knowing backend complexity.",
      ],
      corrections: [
        "Frame Next.js as the better default for this specific AI SaaS MVP path, not universally.",
      ],
      qualityScore: 82,
    },
    finalAnswer: {
      directAnswer:
        "Start with Next.js if your immediate goal is to build and demo an AI SaaS product quickly, then add backend depth only where the product actually needs it.",
      steps: [
        "Ship a small Next.js app with one real AI workflow.",
        "Add structured outputs and validation before adding more features.",
        "Introduce background jobs when you move from single requests to bulk scans.",
        "Re-evaluate backend framework choice only after real product constraints appear.",
      ],
      caveats: [
        "This recommendation assumes a web-first MVP rather than a heavy enterprise backend.",
        "If your product depends on complex permissions or admin systems early, revisit Django sooner.",
      ],
      nextSteps: [
        "Build the static UI and mock data first.",
        "Define schemas before connecting the LLM.",
        "Add one strong demo workflow for both reasoning and scanning.",
      ],
      followUpQuestions: [
        "Do you need complex admin workflows in the first release?",
        "Will the product rely mostly on API orchestration or user-facing workflows?",
      ],
    },
  });
}

export const mockReasoningRunFixture = buildMockReasoningRun(
  "Should I learn Next.js or Django first if I want to build AI SaaS products?",
  "general",
);

export function createMockReasoningRun(input: string, mode: ReasoningMode): ReasoningRun {
  parseReasoningRunInput({ input, mode });
  return buildMockReasoningRun(input, mode);
}
