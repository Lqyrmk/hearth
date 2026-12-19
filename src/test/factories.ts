import type { Todo } from "@/domain/types";

/** 测试用的 todo 工厂：只写关心的字段，其余取默认值。 */
export function makeTodo(partial: Partial<Todo> & { id: string }): Todo {
  return {
    listId: null,
    parentId: null,
    title: partial.id,
    notes: null,
    status: "open",
    dueAt: null,
    scheduledFor: null,
    position: 0,
    createdAt: "2026-01-01T00:00:00.000Z",
    completedAt: null,
    completedOn: null,
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
    ...partial,
  };
}
