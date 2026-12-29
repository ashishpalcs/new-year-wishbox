import "server-only";
import postgres from "postgres";

const store = globalThis as unknown as { wishboxSql?: postgres.Sql };

/** Connects on first use, so the site can be built without a database. */
export function db() {
  if (!store.wishboxSql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");
    store.wishboxSql = postgres(url, {
      max: Number(process.env.DB_POOL_SIZE ?? 3),
      idle_timeout: 20,
      connect_timeout: 10,
      // Supabase's transaction pooler has no prepared statements, and it hangs
      // when a connection sends a query before the last one has been answered.
      prepare: false,
      max_pipeline: 1,
    });
  }
  return store.wishboxSql;
}
