import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sql } from "@/lib/db";
import groq, { MODEL } from "@/lib/groq/client";
import { applyGraphDiff, getTopNodes } from "@/lib/graph/operations";
import type { MindGraph, GraphDiff, PsychologicalSignal } from "@/types";

interface UpdateFromJournalBody {
  journalEntryId: string;
  content: string;
}

const EMPTY_GRAPH: MindGraph = {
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

async function processJournalUpdate(
  userId: string,
  journalEntryId: string,
  content: string
): Promise<void> {
  try {
    // Fetch current graph from profiles
    const rows = await sql`
      SELECT mind_graph FROM profiles WHERE id = ${userId}
    `;
    const rawGraph = rows[0]?.mind_graph as MindGraph | null;
    const currentGraph: MindGraph = rawGraph ?? EMPTY_GRAPH;

    // ── First Groq call: extract psychological signals ────────────────────────
    let signals: PsychologicalSignal[] = [];
    try {
      const signalResponse = await groq.chat.completions.create({
        model: MODEL,
        messages: [
          {
            role: "system",
            content:
              "You are a psychological analyst. Extract signals from this journal entry.",
          },
          {
            role: "user",
            content: `Journal entry:\n\n${content.slice(0, 3000)}\n\nReturn a JSON array of psychological signals. Each signal: { layer: one of [core_self, emotional_architecture, cognitive_engine, relational_world, biographical_memory, surface_preferences], type: string, label: string, intensity: 0-1, evidence_excerpt: string }. Return only valid JSON array, no explanation.`,
          },
        ],
        stream: false,
        max_tokens: 1024,
        temperature: 0.3,
      });

      const rawText =
        signalResponse.choices[0]?.message?.content ?? "";
      const jsonMatch = rawText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        signals = JSON.parse(jsonMatch[0]) as PsychologicalSignal[];
      }
    } catch (err) {
      console.error("[update-from-journal] signal extraction error:", err);
      return;
    }

    if (!signals || signals.length === 0) return;

    // ── Second Groq call: generate graph diff ────────────────────────────────
    const topNodes = getTopNodes(currentGraph, 10);
    const topNodesText = topNodes
      .map(
        (n) =>
          `id:${n.id} label:"${n.label}" layer:${n.layer} confidence:${n.confidence.toFixed(2)}`
      )
      .join("\n");

    let diff: GraphDiff | null = null;
    try {
      const diffResponse = await groq.chat.completions.create({
        model: MODEL,
        messages: [
          {
            role: "system",
            content:
              "You are a graph update engine for a psychological model.",
          },
          {
            role: "user",
            content: `Current graph nodes (top 10 by confidence):\n${topNodesText || "None yet"}\n\nSignals detected:\n${JSON.stringify(signals, null, 2)}\n\nGenerate a graph diff. Return JSON: { node_diffs: [...], edge_diffs: [...], source: 'journal', generated_at: ISO_string }. Each node_diff: { id: uuid_or_existing_id, action: 'create'|'update', label, type, layer, confidence_delta, new_evidence }. Return only valid JSON.`,
          },
        ],
        stream: false,
        max_tokens: 2048,
        temperature: 0.2,
      });

      const rawText =
        diffResponse.choices[0]?.message?.content ?? "";
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as {
          node_diffs?: unknown[];
          edge_diffs?: unknown[];
        };
        diff = {
          node_diffs: (parsed.node_diffs ?? []) as GraphDiff["node_diffs"],
          edge_diffs: (parsed.edge_diffs ?? []) as GraphDiff["edge_diffs"],
          source: "journal",
          generated_at: new Date().toISOString(),
        };
      }
    } catch (err) {
      console.error("[update-from-journal] diff generation error:", err);
      return;
    }

    if (!diff) return;

    // ── Apply diff and persist ────────────────────────────────────────────────
    const updatedGraph = applyGraphDiff(currentGraph, diff);

    await sql`
      UPDATE profiles
      SET mind_graph = ${JSON.stringify(updatedGraph)}, updated_at = NOW()
      WHERE id = ${userId}
    `;

    await sql`
      UPDATE journal_entries
      SET processed = true
      WHERE id = ${journalEntryId}
    `;
  } catch (err) {
    console.error("[update-from-journal] background processing error:", err);
  }
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: UpdateFromJournalBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { journalEntryId, content } = body;

  if (!journalEntryId || !content) {
    return NextResponse.json(
      { error: "journalEntryId and content are required" },
      { status: 400 }
    );
  }

  // Await processing so Vercel doesn't terminate the function early
  await processJournalUpdate(userId, journalEntryId, content);

  return NextResponse.json({ success: true, processing: false });
}
