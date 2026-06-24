import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AuditEvent } from "@/lib/security/schemas";

type AuditTrailViewProps = {
  events: AuditEvent[];
};

export function AuditTrailView({ events }: AuditTrailViewProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Audit Trail</CardTitle>
        <CardDescription>
          Processor and human-review events captured during the scan pipeline.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {events.map((event) => (
          <div key={event.id} className="rounded-lg border p-4">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-medium">{event.agentName}</p>
              <Badge variant="outline">{event.eventType}</Badge>
              <span className="text-xs text-muted-foreground">
                {new Date(event.createdAt).toLocaleString()}
              </span>
            </div>
            <p className="mt-2 text-muted-foreground">{event.inputSummary}</p>
            <p className="mt-1">{event.outputSummary}</p>
            {event.metadata ? (
              <pre className="mt-3 overflow-x-auto rounded-md bg-muted p-3 text-xs text-muted-foreground">
                {JSON.stringify(event.metadata, null, 2)}
              </pre>
            ) : null}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
