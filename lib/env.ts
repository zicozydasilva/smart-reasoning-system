import { z } from "zod";

const envSchema = z.object({
  OPENAI_API_KEY: z.string().min(1).optional(),
  LLM_MODEL: z.string().default("gpt-4.1-mini"),
  LLM_TIMEOUT_MS: z.coerce.number().int().positive().default(30_000),
  LLM_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  LLM_RETRY_DELAY_MS: z.coerce.number().int().positive().default(500),
  DATABASE_PATH: z.string().default("data/app.db"),
  SCAN_JOB_MODE: z.enum(["inline", "inngest"]).default("inline"),
  INNGEST_EVENT_KEY: z.string().optional(),
  INNGEST_SIGNING_KEY: z.string().optional(),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
});

export type Env = z.infer<typeof envSchema>;

function getEnv(): Env {
  return envSchema.parse({
    OPENAI_API_KEY: process.env.OPENAI_API_KEY,
    LLM_MODEL: process.env.LLM_MODEL,
    LLM_TIMEOUT_MS: process.env.LLM_TIMEOUT_MS,
    LLM_MAX_RETRIES: process.env.LLM_MAX_RETRIES,
    LLM_RETRY_DELAY_MS: process.env.LLM_RETRY_DELAY_MS,
    DATABASE_PATH: process.env.DATABASE_PATH,
    SCAN_JOB_MODE: process.env.SCAN_JOB_MODE,
    INNGEST_EVENT_KEY: process.env.INNGEST_EVENT_KEY,
    INNGEST_SIGNING_KEY: process.env.INNGEST_SIGNING_KEY,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  });
}

export const env = getEnv();

export function hasLlmApiKey(): boolean {
  return Boolean(env.OPENAI_API_KEY);
}
