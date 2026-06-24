import { ReasoningWorkspace } from "@/components/reasoning/reasoning-workspace";

export default function ReasonPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center rounded-full border px-3 py-1 text-xs text-muted-foreground">
          Phase 6 · persisted reasoning history
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Reasoning Assistant</h1>
        <p className="text-muted-foreground">
          Submit a complex problem and receive a structured answer from the five-stage reasoning
          pipeline.
        </p>
      </div>

      <ReasoningWorkspace />
    </div>
  );
}
