"use client";

import { useCallback, useEffect, useState } from "react";
import { History } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { ReasoningRun } from "@/lib/reasoning/schemas";

type ReasoningHistoryItem = {
  id: string;
  input: string;
  mode: ReasoningRun["mode"];
  createdAt: string;
  qualityScore: number;
};

type ReasoningHistoryPanelProps = {
  onSelect?: (run: ReasoningRun) => void;
  refreshKey?: number;
};

export function ReasoningHistoryPanel({ onSelect, refreshKey = 0 }: ReasoningHistoryPanelProps) {
  const [items, setItems] = useState<ReasoningHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/reason");
      const payload = (await response.json()) as {
        ok: boolean;
        runs?: ReasoningHistoryItem[];
        error?: string;
      };

      if (!response.ok || !payload.ok || !payload.runs) {
        setError(payload.error ?? "Failed to load reasoning history.");
        setItems([]);
        return;
      }

      setItems(payload.runs);
    } catch {
      setError("Could not load reasoning history.");
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory, refreshKey]);

  async function handleOpen(id: string) {
    if (!onSelect) {
      return;
    }

    const response = await fetch(`/api/reason/${id}`);
    const payload = (await response.json()) as { ok: boolean; run?: ReasoningRun };

    if (response.ok && payload.ok && payload.run) {
      onSelect(payload.run);
    }
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <History className="size-4 text-primary" />
          <CardTitle className="text-base">Recent reasoning runs</CardTitle>
        </div>
        <CardDescription>Persisted runs survive page refresh.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {isLoading ? <p className="text-sm text-muted-foreground">Loading history...</p> : null}
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        {!isLoading && !error && items.length === 0 ? (
          <p className="text-sm text-muted-foreground">No saved reasoning runs yet.</p>
        ) : null}

        {items.map((item) => (
          <div key={item.id} className="rounded-lg border p-3">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant="outline">{item.mode}</Badge>
              <Badge variant="secondary">Quality {item.qualityScore}</Badge>
            </div>
            <p className="line-clamp-2 text-sm">{item.input}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              {new Date(item.createdAt).toLocaleString()}
            </p>
            {onSelect ? (
              <Button
                variant="ghost"
                className="mt-2 h-8 px-0"
                onClick={() => void handleOpen(item.id)}
              >
                Reopen
              </Button>
            ) : null}
          </div>
        ))}

        <Button variant="outline" size="sm" onClick={() => void loadHistory()}>
          Refresh history
        </Button>
      </CardContent>
    </Card>
  );
}
