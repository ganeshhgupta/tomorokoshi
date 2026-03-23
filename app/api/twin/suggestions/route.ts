import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import groq, { MODEL } from "@/lib/groq/client";

interface SuggestionsBody {
  lastUserMessage: string;
  lastTwinMessage: string;
  topic?: string;
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: SuggestionsBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { lastUserMessage, lastTwinMessage } = body;

  try {
    const response = await groq.chat.completions.create({
      model: MODEL,
      messages: [
        {
          role: "system",
          content:
            "You generate short, natural reply suggestions for a reflective conversation. Generate exactly 4 options the user might want to say next. They should feel like things a real person would actually type — some short and casual, some slightly deeper. Vary the emotional register. Return only a JSON array of 4 strings, nothing else.",
        },
        {
          role: "user",
          content: `The user said: "${lastUserMessage}"\n\nThe twin replied: "${lastTwinMessage}"\n\nWhat are 4 natural things the user might say next? Return only a JSON array of 4 short strings.`,
        },
      ],
      stream: false,
      max_tokens: 200,
      temperature: 0.9,
    });

    const raw = response.choices[0]?.message?.content ?? "[]";
    const match = raw.match(/\[[\s\S]*?\]/);
    if (!match) {
      return NextResponse.json({ suggestions: [] });
    }

    const parsed = JSON.parse(match[0]) as unknown[];
    const suggestions = parsed
      .filter((s): s is string => typeof s === "string")
      .slice(0, 4);

    return NextResponse.json({ suggestions });
  } catch (err) {
    console.error("[twin/suggestions] error:", err);
    return NextResponse.json({ suggestions: [] });
  }
}
