import { ScanWorkspace } from "@/components/security/scan-workspace";

export default function ScanPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center rounded-full border px-3 py-1 text-xs text-muted-foreground">
          Phase 7 · background scan workers
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Codebase Scanner</h1>
        <p className="text-muted-foreground">
          Paste a code sample and preview how the security report, findings, and audit trail will look.
        </p>
      </div>

      <ScanWorkspace />
    </div>
  );
}
