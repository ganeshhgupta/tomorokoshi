import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sql } from "@/lib/db";
import { getTopNodes } from "@/lib/graph/operations";
import type { MindGraph } from "@/types";

interface Insight {
  text: string;
  layer: string;
  confidence: number;
  node_id: string;
}

function buildInsightText(label: string): string {
  return `Your patterns suggest a tendency toward ${label.toLowerCase()}`;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rows = await sql`
      SELECT mind_graph FROM profiles WHERE id = ${userId}
    `;

    const rawGraph = rows[0]?.mind_graph as MindGraph | null;
    const graph: MindGraph = rawGraph ?? {
      nodes: [],
      edges: [],
      meta: {
        version: 1,
        last_updated: new Date().toISOString(),
        total_entries_processed: 0,
        total_mcqs_processed: 0,
        dominant_layer: null,
        overall_confidence: 0,
      },
    };

    // Get top 5 highest-confidence nodes
    const topNodes = getTopNodes(graph, 5);

    const insights: Insight[] = topNodes.map((node) => ({
      text: buildInsightText(node.label),
      layer: node.layer,
      confidence: node.confidence,
      node_id: node.id,
    }));

    return NextResponse.json({ insights });
  } catch (err) {
    console.error("[insights/GET] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
