/** 只到天的日期，形如 "2026-12-14"。全程本地时区，不做 UTC 换算。 */
export type IsoDate = string;

/** ISO 时间戳，用于 created_at / completed_at。 */
export type IsoInstant = string;

export type TodoStatus = "open" | "done";

/** 项目书签色 token，对应 index.css 里的 --tag-1..6。 */
export type ProjectColor = "tag-1" | "tag-2" | "tag-3" | "tag-4" | "tag-5" | "tag-6";

export interface TodoList {
  id: string;
  name: string;
  /** 用户选过或创建时随机分到的颜色，存在项目上，不随排序变化 */
  color: ProjectColor;
  position: number;
  /** 预留给以后的 Inbox；v1 恒为 false */
  isInbox: boolean;
  createdAt: IsoInstant;
}

export interface Todo {
  id: string;
  listId: string | null;
  /** 预留给子任务；v1 恒为 null */
  parentId: string | null;
  title: string;
  notes: string | null;
  status: TodoStatus;
  /** 外部约束：什么时候必须完成 */
  dueAt: IsoDate | null;
  /** 我自己的安排：打算哪天做 */
  scheduledFor: IsoDate | null;
  position: number;
  createdAt: IsoInstant;
  completedAt: IsoInstant | null;
  /** 完成计入的本地日期；与 completed_on 一致，热力图和「按时/逾期完成」标签都看它 */
  completedOn: IsoDate | null;
  updatedAt: IsoInstant;
  deletedAt: IsoInstant | null;
}

/** 「今天」视图的三段结构，顺序即渲染顺序。 */
export interface TodayView {
  /** 截止日已经过去的（包括安排日在今天或以后但已逾期的） */
  overdue: Todo[];
  /** 未逾期，但以前安排过、还没做完的 */
  leftovers: Todo[];
  /** 未逾期，安排在今天或今天截止的 */
  today: Todo[];
}

/** 一天的活跃记录：新建与完成各算一次，颜色档位用两者之和。 */
export interface DayCount {
  date: IsoDate;
  created: number;
  completed: number;
}

export type HeatLevel = 0 | 1 | 2 | 3 | 4;

export interface HeatCell {
  date: IsoDate;
  /** 新建 + 完成的总次数，用于颜色档位 */
  count: number;
  created: number;
  completed: number;
  level: HeatLevel;
  /** 是否落在查询区间内（区间外的格子只用来补齐首尾周） */
  inRange: boolean;
}

export interface HeatWeek {
  start: IsoDate;
  cells: HeatCell[];
}

export interface Heatmap {
  weeks: HeatWeek[];
  total: number;
  activeDays: number;
  currentStreak: number;
  bestStreak: number;
}
