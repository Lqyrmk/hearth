import Database from "@tauri-apps/plugin-sql";
import { drizzle } from "drizzle-orm/sqlite-proxy";
import { seedDefaultLists } from "@/data/seed";
import { migrate } from "./migrate";
import * as schema from "./schema";

/**
 * 前端跑在 WebView 里，碰不到硬盘，所以 SQL 必须交给 Rust 侧执行。
 * sqlite-proxy 就是这个转交点：Drizzle 生成 SQL，这里递给 plugin-sql。
 */

const DB_URL = "sqlite:hearth.db";

function createDb(sqlite: Database) {
  return drizzle(
    async (sql, params, method) => {
      if (method === "run") {
        await sqlite.execute(sql, params);
        return { rows: [] };
      }

      const rows = await sqlite.select<Record<string, unknown>[]>(sql, params);

      // drizzle 的 sqlite-proxy 按「列的位置」取值（mapResultRow(fields, row)），
      // 而 plugin-sql 返回的是对象。必须转成值数组；对象键顺序就是 SELECT 的列顺序。
      if (method === "get") {
        const row = rows[0];
        return { rows: row ? Object.values(row) : [] };
      }

      return { rows: rows.map((row) => Object.values(row)) };
    },
    { schema },
  );
}

export type AppDatabase = ReturnType<typeof createDb>;

let opening: Promise<AppDatabase> | null = null;

async function bootstrap(): Promise<AppDatabase> {
  const sqlite = await Database.load(DB_URL);

  // 主窗口与捕获窗口会同时开两个连接：
  // WAL 让读写不互锁，busy_timeout 让抢锁时等待而不是直接抛错。
  await sqlite.select("PRAGMA journal_mode = WAL");
  await sqlite.select("PRAGMA busy_timeout = 5000");
  await sqlite.select("PRAGMA foreign_keys = ON");

  await migrate(sqlite);
  await seedDefaultLists(sqlite);

  return createDb(sqlite);
}

/** 单例：同一进程内只开一次连接。 */
export function getDb(): Promise<AppDatabase> {
  opening ??= bootstrap();
  return opening;
}
