import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { sql } from "@/lib/db";
import type { UserProfile } from "@/types";

interface ProfilePatchBody {
  display_name?: string;
  onboarding_completed?: boolean;
}

export async function GET() {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const rows = await sql`
      SELECT
        p.id,
        u.email,
        p.display_name,
        p.mind_graph,
        p.onboarding_completed,
        p.created_at,
        p.updated_at,
        p.streak_days,
        p.total_entries
      FROM profiles p
      JOIN users u ON u.id = p.id
      WHERE p.id = ${userId}
    `;

    if (!rows[0]) {
      return NextResponse.json({ error: "Profile not found" }, { status: 404 });
    }

    return NextResponse.json({ profile: rows[0] as UserProfile });
  } catch (err) {
    console.error("[profile/GET] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string })?.id;

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: ProfilePatchBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { display_name, onboarding_completed } = body;

  if (display_name === undefined && onboarding_completed === undefined) {
    return NextResponse.json(
      { error: "No updatable fields provided" },
      { status: 400 }
    );
  }

  try {
    // Build and execute the dynamic update query
    if (display_name !== undefined && onboarding_completed !== undefined) {
      await sql`
        UPDATE profiles
        SET
          display_name = ${display_name},
          onboarding_completed = ${onboarding_completed},
          updated_at = NOW()
        WHERE id = ${userId}
      `;
    } else if (display_name !== undefined) {
      await sql`
        UPDATE profiles
        SET
          display_name = ${display_name},
          updated_at = NOW()
        WHERE id = ${userId}
      `;
    } else if (onboarding_completed !== undefined) {
      await sql`
        UPDATE profiles
        SET
          onboarding_completed = ${onboarding_completed},
          updated_at = NOW()
        WHERE id = ${userId}
      `;
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[profile/PATCH] error:", err);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
