import type { ScanReport } from "@/lib/jobs/schemas";

function formatFinding(finding: ScanReport["findings"][number], index: number): string {
  return `### ${index + 1}. ${finding.title}

- **Severity:** ${finding.severity}
- **Confidence:** ${finding.confidence}
- **Status:** ${finding.status}
- **Category:** ${finding.category}
- **File:** \`${finding.filePath}\`
${finding.ruleId ? `- **Rule:** \`${finding.ruleId}\`` : ""}

${finding.description}
${finding.confidenceExplanation ? `\n**Confidence explanation:** ${finding.confidenceExplanation}\n` : ""}

**Evidence**

\`\`\`
${finding.evidence}
\`\`\`

**Remediation**

${finding.remediation}
`;
}

export function scanReportToMarkdown(report: ScanReport): string {
  const severitySummary = report.findings.reduce<Record<string, number>>((acc, finding) => {
    acc[finding.severity] = (acc[finding.severity] ?? 0) + 1;
    return acc;
  }, {});

  const severityLines = Object.entries(severitySummary)
    .map(([severity, count]) => `- ${severity}: ${count}`)
    .join("\n");

  const scannedPaths = report.summary.scannedPaths.map((path) => `- \`${path}\``).join("\n");
  const auditTrail = report.auditEvents
    .map(
      (event) =>
        `- **${event.agentName}** (\`${event.eventType}\`): ${event.outputSummary}`,
    )
    .join("\n");

  const findingsSection =
    report.findings.length === 0
      ? "_No findings detected._\n"
      : report.findings.map((finding, index) => formatFinding(finding, index)).join("\n");

  return `# Security Scan Report: ${report.repositoryName}

**Job ID:** ${report.id}  
**Status:** ${report.status}  
**Source:** ${report.sourceType}  
**Created:** ${report.createdAt}

## Summary

${report.summary.riskOverview}

| Field | Value |
| --- | --- |
| Framework | ${report.summary.framework} |
| Package manager | ${report.summary.packageManager} |
| Files scanned | ${report.processedFiles}/${report.totalFiles} |
| Findings | ${report.findings.length} |

### Severity breakdown

${severityLines || "- none"}

## Scanned paths

${scannedPaths}

## Findings

${findingsSection}

## Audit trail

${auditTrail}
`;
}
