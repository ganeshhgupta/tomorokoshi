import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sql } from "@/lib/db";
import groq, { MODEL } from "@/lib/groq/client";
import { applyGraphDiff, getTopNodes } from "@/lib/graph/operations";
import type { MindGraph, GraphDiff } from "@/types";

interface UpdateFromMCQBody {
  questionId: string;
  questionText: string;
  answerIndex: number;
  answerText: string;
  layers: string[];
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

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: UpdateFromMCQBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { questionId, questionText, answerIndex, answerText, layers } = body;

  if (!questionId || !questionText || !answerText) {
    return NextResponse.json(
      { error: "questionId, questionText, and answerText are required" },
      { status: 400 }
    );
  }

  try {
    // Save the MCQ answer to the database
    await sql`
      INSERT INTO mcq_answers (user_id, question_id, question_text, answer_index, answer_text, layers)
      VALUES (
        ${userId},
        ${questionId},
        ${questionText},
        ${answerIndex ?? 0},
        ${answerText},
        ${layers ?? []}
      )
    `;

    // Fetch current graph
    const rows = await sql`
      SELECT mind_graph FROM profiles WHERE id = ${userId}
    `;
    const rawGraph = rows[0]?.mind_graph as MindGraph | null;
    const currentGraph: MindGraph = rawGraph ?? EMPTY_GRAPH;

    // Build relevant nodes summary (biased toward layers probed by this question)
    const relevantNodes = getTopNodes(currentGraph, 15)
      .filter(
        (n) =>
          (layers ?? []).includes(n.layer) ||
          currentGraph.nodes.indexOf(n) < 5
      )
      .slice(0, 10);

    const relevantNodesText =
      relevantNodes.length > 0
        ? relevantNodes
            .map(
              (n) =>
                `id:${n.id} label:"${n.label}" layer:${n.layer} confidence:${n.confidence.toFixed(2)}`
            )
            .join("\n")
        : "None yet";

    // Single Groq call: generate minimal diff from MCQ signal
    let diff: GraphDiff | null = null;
    try {
      const response = await groq.chat.completions.create({
        model: MODEL,
        messages: [
          {
            role: "system",
            content: "You are a psychological profile update engine.",
          },
          {
            role: "user",
            content: `MCQ signal: Question: ${questionText}\nAnswer chosen: ${answerText}\nPsychological layers probed: ${(layers ?? []).join(", ")}\n\nCurrent relevant graph nodes:\n${relevantNodesText}\n\nGenerate a graph diff JSON: { node_diffs: [...], edge_diffs: [], source: 'mcq', generated_at: ISO_string }. Return only valid JSON.`,
          },
        ],
        stream: false,
        max_tokens: 1024,
        temperature: 0.2,
      });

      const rawText = response.choices[0]?.message?.content ?? "";
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]) as {
          node_diffs?: unknown[];
          edge_diffs?: unknown[];
        };
        diff = {
          node_diffs: (parsed.node_diffs ?? []) as GraphDiff["node_diffs"],
          edge_diffs: (parsed.edge_diffs ?? []) as GraphDiff["edge_diffs"],
          source: "mcq",
          generated_at: new Date().toISOString(),
        };
      }
    } catch (err) {
      console.error("[update-from-mcq] Groq error:", err);
      // Continue without diff — still return success
    }

    if (diff) {
      const updatedGraph = applyGraphDiff(currentGraph, diff);
      await sql`
        UPDATE profiles
        SET mind_graph = ${JSON.stringify(updatedGraph)}, updated_at = NOW()
        WHERE id = ${userId}
      `;
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[update-from-mcq] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
