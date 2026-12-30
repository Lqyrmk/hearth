import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { PROJECT_COLORS } from "../domain/projectColor";

/**
 * 存储层 schema —— 全库唯一真相。
 * 改这里之后跑 `pnpm db:generate`，迁移 SQL 会落到 ./drizzle，应用启动时自动执行。
 *
 * 几个刻意的决定：
 * - 日期只存 "YYYY-MM-DD"，不存时间戳，省掉时区问题
 * - updated_at / deleted_at 从第一天就有，将来接同步时不用迁移历史数据
 * - 不建子任务表，用 parent_id 预留
 */

export const lists = sqliteTable("lists", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  /** 项目自己的书签色 token（tag-1..tag-6），不是按顺序现算的 */
  color: text("color", { enum: PROJECT_COLORS }).notNull().default("tag-1"),
  position: integer("position").notNull().default(0),
  isInbox: integer("is_inbox", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull(),
});

export const todos = sqliteTable(
  "todos",
  {
    id: text("id").primaryKey(),
    listId: text("list_id").references(() => lists.id, { onDelete: "set null" }),
    parentId: text("parent_id"),
    title: text("title").notNull(),
    notes: text("notes"),
    status: text("status", { enum: ["open", "done"] })
      .notNull()
      .default("open"),
    /** 外部约束：什么时候必须完成 */
    dueAt: text("due_at"),
    /** 我自己的安排：打算哪天做 */
    scheduledFor: text("scheduled_for"),
    position: integer("position").notNull().default(0),
    createdAt: text("created_at").notNull(),
    completedAt: text("completed_at"),
    /**
     * 完成当天的本地日期。热力图用它分组。
     * 不能拿 completed_at（UTC 时间戳）算 date()，东八区早上 7 点完成会掉到前一天。
     */
    completedOn: text("completed_on"),
    updatedAt: text("updated_at").notNull(),
    deletedAt: text("deleted_at"),
  },
  (table) => [
    index("idx_todos_status_due").on(table.status, table.dueAt),
    index("idx_todos_scheduled").on(table.scheduledFor),
    index("idx_todos_completed_on").on(table.completedOn),
  ],
);

export type ListRow = typeof lists.$inferSelect;
export type TodoRow = typeof todos.$inferSelect;
