import type Database from "@tauri-apps/plugin-sql";

/**
 * 首次运行时塞几个常用分类，避免空荡荡的侧栏。
 *
 * 两个刻意的决定：
 * - 用固定 id + INSERT OR IGNORE：主窗口和捕获窗口可能同时启动，
 *   两边都会跑一次播种，固定 id 让第二次插入变成无害空操作。
 * - 只有整个库都空着才播种：用户主动删光项目后，下一次启动不会被塞回来。
 */
const DEFAULT_LISTS = [
  { id: "0190a000-0000-7000-8000-000000000001", name: "生活", color: "tag-1" },
  { id: "0190a000-0000-7000-8000-000000000002", name: "工作", color: "tag-2" },
  { id: "0190a000-0000-7000-8000-000000000003", name: "学习", color: "tag-3" },
] as const;

export async function seedDefaultLists(sqlite: Database): Promise<void> {
  const rows = await sqlite.select<{ n: number }[]>(
    "SELECT (SELECT count(*) FROM lists) + (SELECT count(*) FROM todos) AS n",
  );
  if ((rows[0]?.n ?? 0) > 0) return;

  const now = new Date().toISOString();
  for (const [index, list] of DEFAULT_LISTS.entries()) {
    await sqlite.execute(
      "INSERT OR IGNORE INTO lists (id, name, color, position, is_inbox, created_at) VALUES ($1, $2, $3, $4, 0, $5)",
      [list.id, list.name, list.color, index, now],
    );
  }
}
