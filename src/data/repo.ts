import { and, count, desc, eq, gte, isNotNull, isNull, lte, sql } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";
import { getDb } from "@/db/client";
import { lists, todos, type ListRow, type TodoRow } from "@/db/schema";
import { completionTimestampFor } from "@/domain/completion";
import { toIsoDate } from "@/domain/dates";
import { normalizeProjectColor } from "@/domain/projectColor";
import type { DayCount, IsoDate, IsoInstant, ProjectColor, Todo, TodoList } from "@/domain/types";

/**
 * 数据网关。UI 只认这个对象，永远不直接拼 SQL。
 *
 * 刻意偏"薄"：只做读写，不做业务判断（那些在 src/domain 里，可以单测）。
 * 数据量是自用级别，所以「今天/全部/以后」这些视图在内存里算，而不是每种视图一条 SQL。
 */

export interface NewTodoInput {
  title: string;
  listId?: string | null;
  dueAt?: IsoDate | null;
  scheduledFor?: IsoDate | null;
  notes?: string | null;
}

export type TodoPatch = Partial<
  Pick<Todo, "title" | "notes" | "listId" | "dueAt" | "scheduledFor">
>;

export interface NewListInput {
  name: string;
  color: ProjectColor;
}

export type ListPatch = Partial<Pick<TodoList, "name" | "color">>;

/** 一个项目里未完成 / 已完成待办的数量，用于删除确认和提示。 */
export interface ListUsage {
  open: number;
  done: number;
}

export interface Repo {
  lists(): Promise<TodoList[]>;
  listUsage(): Promise<Record<string, ListUsage>>;
  openTodos(): Promise<Todo[]>;
  doneTodos(limit?: number): Promise<Todo[]>;
  heatmap(from: IsoDate, to: IsoDate): Promise<DayCount[]>;
  create(input: NewTodoInput): Promise<string>;
  update(id: string, patch: TodoPatch): Promise<void>;
  complete(id: string, completedOn?: IsoDate | null): Promise<void>;
  uncomplete(id: string): Promise<void>;
  restoreCompletion(
    id: string,
    completedOn: IsoDate,
    completedAt: IsoInstant | null,
  ): Promise<void>;
  remove(id: string): Promise<void>;
  restore(id: string): Promise<void>;
  setScheduled(id: string, date: IsoDate | null): Promise<void>;
  createList(input: NewListInput): Promise<void>;
  updateList(id: string, patch: ListPatch): Promise<void>;
  /** 只删项目并把待办改成无项目，不删除任何待办。 */
  deleteList(id: string): Promise<void>;
}

function toTodo(row: TodoRow): Todo {
  return {
    id: row.id,
    listId: row.listId,
    parentId: row.parentId,
    title: row.title,
    notes: row.notes,
    status: row.status,
    dueAt: row.dueAt,
    scheduledFor: row.scheduledFor,
    position: row.position,
    createdAt: row.createdAt,
    completedAt: row.completedAt,
    completedOn: row.completedOn,
    updatedAt: row.updatedAt,
    deletedAt: row.deletedAt,
  };
}

function toList(row: ListRow): TodoList {
  return {
    id: row.id,
    name: row.name,
    color: normalizeProjectColor(row.color),
    position: row.position,
    isInbox: row.isInbox,
    createdAt: row.createdAt,
  };
}

/** 同一分组内的下一个位置。 */
async function nextPosition(database: Awaited<ReturnType<typeof getDb>>, scheduledFor?: IsoDate) {
  const condition = scheduledFor
    ? and(eq(todos.scheduledFor, scheduledFor), eq(todos.status, "open"))
    : undefined;

  const query = database
    .select({ max: sql<number>`coalesce(max(${todos.position}), 0)` })
    .from(todos);

  const [row] = condition ? await query.where(condition) : await query;
  return Number(row?.max ?? 0) + 1;
}

export const repo: Repo = {
  async lists() {
    const db = await getDb();
    const rows = await db
      .select()
      .from(lists)
      .orderBy(lists.position, lists.createdAt, lists.id);
    return rows.map(toList);
  },

  async listUsage() {
    const db = await getDb();
    const rows = await db
      .select({ listId: todos.listId, status: todos.status, total: count() })
      .from(todos)
      .where(and(isNotNull(todos.listId), isNull(todos.deletedAt)))
      .groupBy(todos.listId, todos.status);

    const usage: Record<string, ListUsage> = {};
    for (const row of rows) {
      if (!row.listId) continue;
      const entry = usage[row.listId] ?? { open: 0, done: 0 };
      entry[row.status] = Number(row.total);
      usage[row.listId] = entry;
    }
    return usage;
  },

  async openTodos() {
    const db = await getDb();
    const rows = await db
      .select()
      .from(todos)
      .where(and(eq(todos.status, "open"), isNull(todos.deletedAt)));
    return rows.map(toTodo);
  },

  async doneTodos(limit = 400) {
    const db = await getDb();
    const rows = await db
      .select()
      .from(todos)
      .where(and(eq(todos.status, "done"), isNull(todos.deletedAt)))
      .orderBy(desc(todos.completedAt))
      .limit(limit);
    return rows.map(toTodo);
  },

  async heatmap(from: IsoDate, to: IsoDate) {
    const db = await getDb();

    // 完成：用完成时写入的本地日期 completed_on。
    const completedRows = await db
      .select({ date: todos.completedOn, count: sql<number>`count(*)` })
      .from(todos)
      .where(
        and(
          isNotNull(todos.completedOn),
          isNull(todos.deletedAt),
          gte(todos.completedOn, from),
          lte(todos.completedOn, to),
        ),
      )
      .groupBy(todos.completedOn);

    // 新建：created_at 是 UTC 时间戳，必须换算成本地日期后再归组。
    const createdRows = await db
      .select({ createdAt: todos.createdAt })
      .from(todos)
      .where(isNull(todos.deletedAt));

    const byDate = new Map<IsoDate, { created: number; completed: number }>();

    for (const row of createdRows) {
      const date = toIsoDate(new Date(row.createdAt));
      if (date < from || date > to) continue;
      const entry = byDate.get(date) ?? { created: 0, completed: 0 };
      entry.created += 1;
      byDate.set(date, entry);
    }

    for (const row of completedRows) {
      if (row.date === null) continue;
      const entry = byDate.get(row.date) ?? { created: 0, completed: 0 };
      entry.completed += Number(row.count);
      byDate.set(row.date, entry);
    }

    return [...byDate.entries()]
      .map(([date, counts]) => ({ date, created: counts.created, completed: counts.completed }))
      .sort((a, b) => a.date.localeCompare(b.date));
  },

  async create(input) {
    const db = await getDb();
    const id = uuidv7();
    const now = new Date().toISOString();
    const position = await nextPosition(db, input.scheduledFor ?? undefined);

    await db.insert(todos).values({
      id,
      title: input.title.trim(),
      listId: input.listId ?? null,
      notes: input.notes ?? null,
      status: "open",
      dueAt: input.dueAt ?? null,
      scheduledFor: input.scheduledFor ?? null,
      position,
      createdAt: now,
      updatedAt: now,
    });

    return id;
  },

  async update(id, patch) {
    const db = await getDb();
    const values: Partial<TodoRow> = { updatedAt: new Date().toISOString() };

    if (patch.title !== undefined) values.title = patch.title.trim();
    if (patch.notes !== undefined) values.notes = patch.notes;
    if (patch.listId !== undefined) values.listId = patch.listId;
    if (patch.dueAt !== undefined) values.dueAt = patch.dueAt;
    if (patch.scheduledFor !== undefined) values.scheduledFor = patch.scheduledFor;

    await db.update(todos).set(values).where(eq(todos.id, id));
  },

  async complete(id, completedOn) {
    const db = await getDb();
    const now = new Date();
    // 选择过去某天补记时，completed_at 也回填到那天的点击时刻，
    // 不只是热力图（completed_on）计数；「已完成」列表因此也归到所选日期。
    const on = completedOn ?? toIsoDate(now);
    const stamp = completionTimestampFor(on, now);

    await db
      .update(todos)
      .set({
        status: "done",
        completedAt: stamp,
        completedOn: on,
        updatedAt: now.toISOString(),
      })
      .where(eq(todos.id, id));
  },

  async uncomplete(id) {
    const db = await getDb();
    await db
      .update(todos)
      .set({
        status: "open",
        completedAt: null,
        completedOn: null,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(todos.id, id));
  },

  async restoreCompletion(id, completedOn, completedAt) {
    const db = await getDb();
    const now = new Date();
    await db
      .update(todos)
      .set({
        status: "done",
        completedOn,
        completedAt: completedAt ?? completionTimestampFor(completedOn, now),
        updatedAt: now.toISOString(),
      })
      .where(eq(todos.id, id));
  },

  async remove(id) {
    const db = await getDb();
    await db
      .update(todos)
      .set({ deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      .where(eq(todos.id, id));
  },

  async restore(id) {
    const db = await getDb();
    await db
      .update(todos)
      .set({ deletedAt: null, updatedAt: new Date().toISOString() })
      .where(eq(todos.id, id));
  },

  async setScheduled(id, date) {
    const db = await getDb();
    const stamp = new Date().toISOString();

    if (date === null) {
      await db
        .update(todos)
        .set({ scheduledFor: null, updatedAt: stamp })
        .where(eq(todos.id, id));
      return;
    }

    const position = await nextPosition(db, date);
    await db
      .update(todos)
      .set({ scheduledFor: date, position, updatedAt: stamp })
      .where(eq(todos.id, id));
  },

  async createList(input) {
    const db = await getDb();
    const [row] = await db
      .select({ max: sql<number>`coalesce(max(${lists.position}), 0)` })
      .from(lists);

    await db.insert(lists).values({
      id: uuidv7(),
      name: input.name.trim(),
      color: normalizeProjectColor(input.color),
      position: Number(row?.max ?? 0) + 1,
      isInbox: false,
      createdAt: new Date().toISOString(),
    });
  },

  async updateList(id, patch) {
    const db = await getDb();
    const fields: Partial<{ name: string; color: ProjectColor }> = {};
    const name = patch.name?.trim();
    if (name) fields.name = name;
    if (patch.color) fields.color = normalizeProjectColor(patch.color);
    if (Object.keys(fields).length === 0) return;

    await db.update(lists).set(fields).where(eq(lists.id, id));
  },

  async deleteList(id) {
    const db = await getDb();
    const stamp = new Date().toISOString();

    // 先把待办（包括软删除的）解除项目归属并刷新 updated_at，再删项目。
    // 外键的 ON DELETE SET NULL 仍保留作兜底。
    await db.update(todos).set({ listId: null, updatedAt: stamp }).where(eq(todos.listId, id));
    await db.delete(lists).where(eq(lists.id, id));
  },
};
