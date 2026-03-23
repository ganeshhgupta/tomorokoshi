import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sql } from "@/lib/db";
import { countWords } from "@/lib/utils";
import type { JournalEntry } from "@/types";

interface JournalPostBody {
  content: string;
  moodTags: string[];
}

interface JournalEntryRow {
  id: string;
}

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: JournalPostBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { content, moodTags } = body;

  if (!content || content.trim().length < 50) {
    return NextResponse.json(
      { error: "Journal entry must be at least 50 characters" },
      { status: 400 }
    );
  }

  const trimmedContent = content.trim();
  const wordCount = countWords(trimmedContent);

  try {
    // Insert the journal entry
    const insertedRows = await sql`
      INSERT INTO journal_entries (user_id, content, mood_tags, word_count)
      VALUES (${userId}, ${trimmedContent}, ${moodTags ?? []}, ${wordCount})
      RETURNING id
    `;

    const entry = insertedRows[0] as JournalEntryRow | undefined;
    if (!entry) {
      return NextResponse.json(
        { error: "Failed to save journal entry" },
        { status: 500 }
      );
    }

    // Update profile: increment total_entries, update streak_days, set last_journal_date
    const today = new Date().toISOString().split("T")[0]; // YYYY-MM-DD
    await sql`
      UPDATE profiles
      SET
        total_entries = total_entries + 1,
        streak_days = CASE
          WHEN last_journal_date = (CURRENT_DATE - INTERVAL '1 day')::date THEN streak_days + 1
          WHEN last_journal_date = CURRENT_DATE THEN streak_days
          ELSE 1
        END,
        last_journal_date = ${today}::date,
        updated_at = NOW()
      WHERE id = ${userId}
    `;

    // Await graph update so Vercel doesn't kill it after response is sent
    try {
      await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL}/api/graph/update-from-journal`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Cookie: req.headers.get("cookie") ?? "",
          },
          body: JSON.stringify({
            journalEntryId: entry.id,
            content: trimmedContent,
          }),
        }
      );
    } catch (err) {
      console.error("[journal/POST] graph update failed:", err);
    }

    return NextResponse.json({ entryId: entry.id, success: true });
  } catch (err) {
    console.error("[journal/POST] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rows = await sql`
      SELECT id, user_id, content, mood_tags, created_at, word_count
      FROM journal_entries
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT 20
    `;

    return NextResponse.json({ entries: rows as JournalEntry[] });
  } catch (err) {
    console.error("[journal/GET] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
