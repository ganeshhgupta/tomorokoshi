const { Client } = require("pg");
const fs = require("fs");
const path = require("path");

async function initDb() {
  const client = new Client({
    connectionString:
      "postgresql://neondb_owner:npg_KzqtWg1C9OIi@ep-cool-paper-am8mulxn-pooler.c-5.us-east-1.aws.neon.tech/neondb?sslmode=require",
  });

  try {
    await client.connect();
    console.log("Connected to Neon PostgreSQL");

    const schemaPath = path.join(__dirname, "../lib/schema.sql");
    const schema = fs.readFileSync(schemaPath, "utf8");

    // Execute each statement
    const statements = schema
      .split(";")
      .map((s) => s.trim())
      .filter((s) => s.length > 10);

    for (const stmt of statements) {
      try {
        await client.query(stmt);
        console.log("✓", stmt.slice(0, 60).replace(/\n/g, " ") + "...");
      } catch (err) {
        if (err.message.includes("already exists")) {
          console.log("→ already exists, skipping");
        } else {
          console.error("✗ Error:", err.message);
          console.error("  Statement:", stmt.slice(0, 100));
        }
      }
    }

    console.log("\n✅ Database schema initialized successfully");
  } catch (err) {
    console.error("Connection error:", err);
  } finally {
    await client.end();
  }
}

initDb();
