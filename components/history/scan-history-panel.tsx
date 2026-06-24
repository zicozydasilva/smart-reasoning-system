"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { History } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ScanJobSummary } from "@/lib/storage/scan-reports";

type ScanHistoryPanelProps = {
  refreshKey?: number;
};

export function ScanHistoryPanel({ refreshKey = 0 }: ScanHistoryPanelProps) {
  const [items, setItems] = useState<ScanJobSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/scan");
      const payload = (await response.json()) as {
        ok: boolean;
        jobs?: ScanJobSummary[];
        error?: string;
      };

      if (!response.ok || !payload.ok || !payload.jobs) {
        setError(payload.error ?? "Failed to load scan history.");
        setItems([]);
        return;
      }

      setItems(payload.jobs);
    } catch {
      setError("Could not load scan history.");
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory, refreshKey]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <History className="size-4 text-primary" />
          <CardTitle className="text-base">Recent scan jobs</CardTitle>
        </div>
        <CardDescription>Persisted scan progress and reports survive refresh.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? <p className="text-sm text-muted-foreground">Loading history...</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {!isLoading && !error && items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No saved scan jobs yet.</p>
        ) : null}

        {items.map((item) => (
          <div key={item.id} className="rounded-lg border p-3">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <p className="font-medium">{item.repositoryName}</p>
              <Badge variant="outline">{item.status}</Badge>
              <Badge variant="secondary">{item.findingsCount} findings</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {item.processedFiles}/{item.totalFiles} files ·{" "}
              {new Date(item.createdAt).toLocaleString()}
            </p>
            <Button variant="ghost" className="mt-2 h-8 px-0" asChild>
              <Link href={`/scan/${item.id}`}>Open report</Link>
            </Button>
          </div>
        ))}

        <Button variant="outline" size="sm" onClick={() => void loadHistory()}>
          Refresh history
        </Button>
      </CardContent>
    </Card>
  );
}
