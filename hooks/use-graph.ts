"use client";

import { useState, useEffect, useCallback } from "react";
import type { MindGraph } from "@/types";

interface UseGraphReturn {
  graph: MindGraph | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
}

const EMPTY_GRAPH: MindGraph = {
  nodes: [],
  edges: [],
  meta: {
    version: 0,
    last_updated: new Date().toISOString(),
    total_entries_processed: 0,
    total_mcqs_processed: 0,
    dominant_layer: null,
    overall_confidence: 0,
  },
};

export function useGraph(): UseGraphReturn {
  const [graph, setGraph] = useState<MindGraph | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchGraph = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/profile");
      if (!res.ok) {
        if (res.status === 401) {
          setError("Not authenticated");
          setGraph(null);
          return;
        }
        throw new Error("Failed to fetch profile");
      }

      const data = (await res.json()) as {
        profile: { mind_graph: MindGraph | null };
      };
      setGraph(data.profile?.mind_graph ?? EMPTY_GRAPH);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch graph");
      setGraph(EMPTY_GRAPH);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchGraph();
  }, [fetchGraph]);

  return {
    graph,
    loading,
    error,
    refresh: fetchGraph,
  };
}
