import { NextRequest, NextResponse } from "next/server";
import { sql } from "@/lib/db";
import fs from "fs";
import path from "path";

export async function POST(req: NextRequest) {
  const secret = req.headers.get("x-init-secret");
  if (secret !== "tomorokoshi-init") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const schemaPath = path.join(process.cwd(), "lib", "schema.sql");
    const schema = fs.readFileSync(schemaPath, "utf-8");

    await sql.query(schema);

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("[db/init] error:", err);
    return NextResponse.json(
      { error: "Failed to initialize database", details: String(err) },
      { status: 500 }
    );
  }
}
