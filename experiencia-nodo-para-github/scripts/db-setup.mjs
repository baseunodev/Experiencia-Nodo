// Aplica migraciones + seed sobre DATABASE_URL (Supabase o Postgres local).
// Uso: npm run db:setup            (migraciones + seed)
//      npm run db:setup -- --no-seed
import postgres from "postgres";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const url = process.env.DATABASE_URL;
if (!url) { console.error("Falta DATABASE_URL (ver .env.example)"); process.exit(1); }
const sql = postgres(url, { prepare: false, onnotice: () => {} });
const dir = "supabase/migrations";
try {
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()) {
    console.log("→", f);
    await sql.unsafe(readFileSync(join(dir, f), "utf8"));
  }
  if (!process.argv.includes("--no-seed")) {
    console.log("→ seed.sql");
    await sql.unsafe(readFileSync("supabase/seed.sql", "utf8"));
  }
  console.log("Base lista.");
} finally { await sql.end(); }
