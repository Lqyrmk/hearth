import { describe, expect, it } from "vitest";
import { findOpenDuplicates, normalizeTitle, todoPlace } from "@/domain/duplicates";
import type { TodoList } from "@/domain/types";
import { makeTodo } from "@/test/factories";

describe("normalizeTitle", () => {
  it("trims, collapses whitespace and ignores case", () => {
    expect(normalizeTitle("  Buy   Milk  ")).toBe("buy milk");
    expect(normalizeTitle("buy milk")).toBe("buy milk");
    expect(normalizeTitle("买\t牛奶")).toBe("买 牛奶");
  });

  it("normalizes full-width characters", () => {
    expect(normalizeTitle("ＡＢＣ")).toBe("abc");
    expect(normalizeTitle("Ａ\u3000Ｂ")).toBe("a b");
  });

  it("keeps different titles distinct", () => {
    expect(normalizeTitle("买菜")).not.toBe(normalizeTitle("买菜和水果"));
  });
});

describe("findOpenDuplicates", () => {
  it("finds open todos with the same normalized title", () => {
    const existing = makeTodo({ id: "a", title: "买牛奶" });
    const todos = [existing, makeTodo({ id: "b", title: "交房租" })];

    expect(findOpenDuplicates(todos, "  买牛奶 ")).toEqual([existing]);
    expect(findOpenDuplicates(todos, "Buy Milk")).toEqual([]);
  });

  it("matches case, whitespace and width variants", () => {
    const existing = makeTodo({ id: "a", title: "Buy  Milk" });
    expect(findOpenDuplicates([existing], "buy milk")).toEqual([existing]);
    expect(findOpenDuplicates([existing], "ＢＵＹ ＭＩＬＫ")).toEqual([existing]);
  });

  it("ignores done and deleted todos", () => {
    const todos = [
      makeTodo({ id: "done", title: "交房租", status: "done" }),
      makeTodo({
        id: "deleted",
        title: "交房租",
        deletedAt: "2026-12-01T00:00:00.000Z",
      }),
    ];

    expect(findOpenDuplicates(todos, "交房租")).toEqual([]);
  });

  it("returns every matching open todo", () => {
    const first = makeTodo({ id: "a", title: "写周报" });
    const second = makeTodo({ id: "b", title: "写周报" });

    expect(findOpenDuplicates([first, second], "写周报")).toEqual([first, second]);
  });

  it("returns nothing for an empty title", () => {
    const todos = [makeTodo({ id: "a", title: "买牛奶" })];
    expect(findOpenDuplicates(todos, "   ")).toEqual([]);
  });

  it("puts the most urgent duplicate first", () => {
    const undated = makeTodo({ id: "undated", title: "写周报" });
    const later = makeTodo({ id: "later", title: "写周报", dueAt: "2026-12-24" });
    const sooner = makeTodo({ id: "sooner", title: "写周报", dueAt: "2026-12-23" });

    expect(findOpenDuplicates([undated, later, sooner], "写周报")).toEqual([
      sooner,
      later,
      undated,
    ]);
  });
});

describe("todoPlace", () => {
  const lists: TodoList[] = [
    {
      id: "life",
      name: "生活",
      color: "tag-1",
      position: 0,
      isInbox: false,
      createdAt: "2026-01-01T00:00:00.000Z",
    },
  ];
  const today = "2026-12-22";

  it("combines the project name with the due date", () => {
    const dueToday = makeTodo({ id: "a", title: "买牛奶", listId: "life", dueAt: today });
    expect(todoPlace(dueToday, lists, today)).toEqual({ listName: "生活", when: "今天到期" });

    const overdue = makeTodo({ id: "b", title: "买牛奶", dueAt: "2026-12-19" });
    expect(todoPlace(overdue, lists, today)).toEqual({
      listName: "无项目",
      when: "已逾期 3 天",
    });

    const upcoming = makeTodo({ id: "c", title: "买牛奶", dueAt: "2027-01-05" });
    expect(todoPlace(upcoming, lists, today)).toEqual({ listName: "无项目", when: "2027/1/5 到期" });
  });

  it("falls back to the scheduled day when there is no due date", () => {
    const todayTodo = makeTodo({ id: "a", title: "买菜", listId: "life", scheduledFor: today });
    expect(todoPlace(todayTodo, lists, today)).toEqual({
      listName: "生活",
      when: "安排在今天",
    });

    const past = makeTodo({ id: "b", title: "买菜", scheduledFor: "2026-12-16" });
    expect(todoPlace(past, lists, today)).toEqual({
      listName: "无项目",
      when: "安排在 12/16（已过）",
    });

    const tomorrow = makeTodo({ id: "c", title: "买菜", scheduledFor: "2026-12-23" });
    expect(todoPlace(tomorrow, lists, today)).toEqual({
      listName: "无项目",
      when: "安排在明天",
    });
  });

  it("says nothing about dates when neither is set", () => {
    const todo = makeTodo({ id: "a", title: "买菜" });
    expect(todoPlace(todo, lists, today)).toEqual({ listName: "无项目", when: null });
  });
});
