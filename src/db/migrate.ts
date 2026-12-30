import type Database from "@tauri-apps/plugin-sql";

/**
 * 迁移文件由 drizzle-kit 生成，构建时作为纯文本打进包里。
 * 每条语句之间用 drizzle 的 statement-breakpoint 标记分隔。
 */
const SQL_FILES = import.meta.glob("../../drizzle/*.sql", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const BREAKPOINT = "--> statement-breakpoint";

interface AppliedRow {
  name: string;
}

export async function migrate(sqlite: Database): Promise<void> {
  await sqlite.execute(
    `CREATE TABLE IF NOT EXISTS _hearth_migrations (
       name TEXT PRIMARY KEY,
       applied_at TEXT NOT NULL
     )`,
  );

  const appliedRows = await sqlite.select<AppliedRow[]>("SELECT name FROM _hearth_migrations");
  const applied = new Set(appliedRows.map((row) => row.name));

  // 文件名前缀是 0000_ / 0001_，字典序即执行序
  const ordered = Object.keys(SQL_FILES).sort((a, b) => a.localeCompare(b));

  for (const path of ordered) {
    const name = path.split("/").pop();
    if (!name || applied.has(name)) continue;

    const body = SQL_FILES[path];
    if (!body) continue;

    const statements = body
      .split(BREAKPOINT)
      .map((statement) => statement.trim())
      .filter(Boolean);

    for (const statement of statements) {
      try {
        await sqlite.execute(statement);
      } catch (error) {
        // 两个窗口同时首次启动时，另一个可能已经建过表/索引，或先加了同一列。
        // 只有 "already exists" 和 "duplicate column name" 可以吞掉，其余错误必须暴露。
        const message = error instanceof Error ? error.message : String(error);
        if (!/already exists|duplicate column name/i.test(message)) throw error;
      }
    }

    // OR IGNORE：并发时另一个窗口可能先写入了同一条迁移记录
    await sqlite.execute(
      "INSERT OR IGNORE INTO _hearth_migrations (name, applied_at) VALUES ($1, $2)",
      [name, new Date().toISOString()],
    );
  }
}
