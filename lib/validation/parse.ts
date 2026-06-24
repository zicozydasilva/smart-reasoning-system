import { ZodError, type ZodSchema } from "zod";

export class ValidationError extends Error {
  readonly issues: string[];

  constructor(message: string, issues: string[]) {
    super(message);
    this.name = "ValidationError";
    this.issues = issues;
  }
}

export function formatZodError(error: ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "root";
    return `${path}: ${issue.message}`;
  });
}

export function parseWithSchema<T>(schema: ZodSchema<T>, value: unknown, label: string): T {
  const result = schema.safeParse(value);

  if (!result.success) {
    throw new ValidationError(`Invalid ${label}`, formatZodError(result.error));
  }

  return result.data;
}

export function safeParseWithSchema<T>(
  schema: ZodSchema<T>,
  value: unknown,
): { success: true; data: T } | { success: false; error: ValidationError } {
  const result = schema.safeParse(value);

  if (!result.success) {
    return {
      success: false,
      error: new ValidationError("Validation failed", formatZodError(result.error)),
    };
  }

  return { success: true, data: result.data };
}
