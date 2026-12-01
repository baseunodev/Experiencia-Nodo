import "server-only";
import postgres from "postgres";

// Conexión directa a Postgres (Supabase). Sólo servidor: ignora RLS, por eso
// nunca debe importarse desde componentes cliente.
const globalForDb = globalThis as unknown as { __nodoSql?: ReturnType<typeof postgres> };

export const sql =
  globalForDb.__nodoSql ??
  postgres(process.env.DATABASE_URL ?? "", {
    prepare: false, // requerido por el pooler de Supabase (modo transacción)
    max: 5,
    idle_timeout: 20,
    onnotice: () => {},
  });

if (process.env.NODE_ENV !== "production") globalForDb.__nodoSql = sql;
