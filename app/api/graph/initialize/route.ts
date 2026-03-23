import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sql } from "@/lib/db";
import { initializeGraphFromMCQ } from "@/lib/graph/operations";
import type { MCQAnswer, MindGraph } from "@/types";

interface InitializeBody {
  answers: Array<{
    question_id: string;
    question_text: string;
    answer_index: number;
    answer_text: string;
    layers: string[];
  }>;
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: InitializeBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { answers } = body;
  if (!Array.isArray(answers) || answers.length === 0) {
    return NextResponse.json(
      { error: "answers must be a non-empty array" },
      { status: 400 }
    );
  }

  try {
    // Build MCQAnswer objects locally (no need to round-trip to DB for IDs)
    const now = new Date().toISOString();
    const localAnswers: MCQAnswer[] = answers.map((a, i) => ({
      id: `local-${i}`,
      user_id: userId,
      question_id: a.question_id,
      question_text: a.question_text,
      answer_index: a.answer_index,
      answer_text: a.answer_text,
      layers: a.layers,
      created_at: now,
    }));

    // Build the graph immediately from local data (pure JS, no DB needed)
    const graph: MindGraph = initializeGraphFromMCQ(localAnswers);

    // Fire all DB writes in parallel — 10 concurrent inserts + profile UPDATE
    await Promise.all([
      ...answers.map((a) =>
        sql`
          INSERT INTO mcq_answers (user_id, question_id, question_text, answer_index, answer_text, layers)
          VALUES (${userId}, ${a.question_id}, ${a.question_text}, ${a.answer_index}, ${a.answer_text}, ${a.layers})
          ON CONFLICT DO NOTHING
        `
      ),
      sql`
        UPDATE profiles
        SET mind_graph = ${JSON.stringify(graph)}::jsonb, updated_at = NOW()
        WHERE id = ${userId}
      `,
    ]);

    return NextResponse.json({ graph });
  } catch (err) {
    console.error("[graph/initialize] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
