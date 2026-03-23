const { Client } = require("pg");

async function initTriggers() {
  const client = new Client({
    connectionString:
      "postgresql://neondb_owner:npg_KzqtWg1C9OIi@ep-cool-paper-am8mulxn-pooler.c-5.us-east-1.aws.neon.tech/neondb?sslmode=require",
  });

  try {
    await client.connect();

    const statements = [
      `CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql'`,

      `CREATE OR REPLACE TRIGGER update_users_updated_at
  BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()`,

      `CREATE OR REPLACE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()`,
    ];

    for (const stmt of statements) {
      await client.query(stmt);
      console.log("✓", stmt.slice(0, 50).replace(/\n/g, " "));
    }

    console.log("\n✅ Triggers created successfully");
  } catch (err) {
    console.error("Error:", err.message);
  } finally {
    await client.end();
  }
}

initTriggers();
