import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sql } from "@/lib/db";
import { QUESTIONS } from "@/constants/questions";
import type { MindGraph, DiscoveryQuestion } from "@/types";

const QUESTIONS_PER_BATCH = 10;
const RECENCY_WINDOW_DAYS = 30;

interface ShownQuestionRow {
  question_id: string;
}

function getLayerPriorityScores(graph: MindGraph): Map<string, number> {
  const scores = new Map<string, number>();
  for (const node of graph.nodes) {
    // Lower confidence nodes indicate layers that need more probing
    const priority = 1 - node.confidence;
    const existing = scores.get(node.layer) ?? 0;
    scores.set(node.layer, Math.max(existing, priority));
  }
  return scores;
}

function scoreQuestion(
  question: DiscoveryQuestion,
  layerScores: Map<string, number>
): number {
  let total = 0;
  for (const layer of question.layers) {
    // Default 0.5 priority for layers with no nodes yet
    total += layerScores.get(layer) ?? 0.5;
  }
  return total / Math.max(question.layers.length, 1);
}

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Get question IDs shown to this user in the last 30 days
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - RECENCY_WINDOW_DAYS);

    const shownRows = await sql`
      SELECT question_id
      FROM shown_questions
      WHERE user_id = ${userId}
        AND shown_at >= ${cutoff.toISOString()}
    `;

    const recentlyShownIds = new Set(
      (shownRows as ShownQuestionRow[]).map((r) => r.question_id)
    );

    // Fetch user's current graph for layer scoring
    const profileRows = await sql`
      SELECT mind_graph FROM profiles WHERE id = ${userId}
    `;
    const rawGraph = profileRows[0]?.mind_graph as MindGraph | null;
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

    const layerScores = getLayerPriorityScores(graph);

    // Filter out onboarding questions and recently shown ones
    const eligibleQuestions = QUESTIONS.filter(
      (q) => !q.isOnboarding && !recentlyShownIds.has(q.id)
    );

    // If the eligible pool is too small, fall back to all non-onboarding questions
    const pool =
      eligibleQuestions.length >= QUESTIONS_PER_BATCH
        ? eligibleQuestions
        : QUESTIONS.filter((q) => !q.isOnboarding);

    // Score questions, add small randomness to avoid fully deterministic ordering
    const scored = pool
      .map((q) => ({
        question: q,
        score: scoreQuestion(q, layerScores) + (Math.random() - 0.5) * 0.1,
      }))
      .sort((a, b) => b.score - a.score);

    const selected: DiscoveryQuestion[] = scored
      .slice(0, QUESTIONS_PER_BATCH)
      .map((s) => s.question);

    // Record these questions as shown
    if (selected.length > 0) {
      const now = new Date().toISOString();
      for (const q of selected) {
        await sql`
          INSERT INTO shown_questions (user_id, question_id, shown_at)
          VALUES (${userId}, ${q.id}, ${now})
          ON CONFLICT (user_id, question_id) DO UPDATE SET shown_at = ${now}
        `;
      }
    }

    return NextResponse.json({ questions: selected });
  } catch (err) {
    console.error("[discover/questions] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
