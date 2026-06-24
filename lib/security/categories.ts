export const SECURITY_CATEGORIES = {
  secrets: "Secrets Management",
  accessControl: "Broken Access Control",
  openRedirect: "Open Redirect",
  fileUpload: "Insecure File Upload",
  commandExecution: "Command Execution",
  sqlInjection: "SQL Injection",
  dependencies: "Dependency Risk",
  authentication: "Authentication",
} as const;

export type SecurityCategory = (typeof SECURITY_CATEGORIES)[keyof typeof SECURITY_CATEGORIES];
