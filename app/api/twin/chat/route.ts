import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sql } from "@/lib/db";
import groq, { MODEL } from "@/lib/groq/client";
import { buildSystemPrompt } from "@/lib/graph/operations";
import type { MindGraph } from "@/types";

interface ChatBody {
  message: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
}

interface TwinMessageRow {
  id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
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

  let body: ChatBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { message, history } = body;

  if (!message?.trim()) {
    return NextResponse.json(
      { error: "message is required" },
      { status: 400 }
    );
  }

  try {
    // Load graph from profiles
    const profileRows = await sql`
      SELECT mind_graph FROM profiles WHERE id = ${userId}
    `;
    const rawGraph = profileRows[0]?.mind_graph as MindGraph | null;
    const graph: MindGraph = rawGraph ?? EMPTY_GRAPH;

    // Get last 5 twin_messages for this user
    const messageRows = await sql`
      SELECT id, user_id, role, content, created_at
      FROM twin_messages
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT 5
    `;
    const last5Messages = (messageRows as TwinMessageRow[]).reverse();

    // Save the user message to twin_messages
    await sql`
      INSERT INTO twin_messages (user_id, role, content)
      VALUES (${userId}, 'user', ${message})
    `;

    // Build system prompt from the user's psychological graph
    const systemPrompt = buildSystemPrompt(graph);

    // Build the messages array for Groq
    const historyMessages = (history ?? [])
      .slice(-10)
      .map((m) => ({ role: m.role as "user" | "assistant", content: m.content }));

    const dbMessages = last5Messages.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    // Use DB messages when no client history is provided, otherwise use client history
    const contextMessages =
      historyMessages.length > 0 ? historyMessages : dbMessages;

    const stream = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        ...contextMessages,
        { role: "user", content: message },
      ],
      stream: true,
      max_tokens: 500,
      temperature: 0.85,
    });

    const encoder = new TextEncoder();
    let fullResponse = "";

    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const text = chunk.choices[0]?.delta?.content ?? "";
            if (text) {
              fullResponse += text;
              // Send in the format the frontend hook expects: { type: 'delta', text }
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ type: "delta", text })}\n\n`)
              );
            }
          }

          // Save assistant response to DB
          await sql`
            INSERT INTO twin_messages (user_id, role, content)
            VALUES (${userId}, 'assistant', ${fullResponse})
          `;

          // Send done event with full text so the hook can finalize
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: "done", fullText: fullResponse })}\n\n`)
          );
          controller.close();
        } catch (err) {
          console.error("[twin/chat] stream error:", err);
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ error: "Stream interrupted" })}\n\n`
            )
          );
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("[twin/chat] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
