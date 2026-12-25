export type ThemeId = "ember" | "mist" | "moss" | "celadon" | "rose" | "mono";

export interface ThemePreset {
  id: ThemeId;
  /** 面板里显示的中文名 */
  name: string;
  /** 小号英文副标 */
  english: string;
  /** 悬停提示 / 无障碍描述 */
  hint: string;
}

const EMBER: ThemePreset = {
  id: "ember",
  name: "暖纸",
  english: "Ember",
  hint: "暖纸底色与余烬橙，hearth 的默认配色",
};

export const DEFAULT_THEME: ThemePreset = EMBER;

/** 顺序就是主题面板里的展示顺序；颜色变量在 src/styles/index.css。 */
export const THEME_PRESETS: readonly ThemePreset[] = [
  EMBER,
  { id: "mist", name: "雾蓝", english: "Mist", hint: "冷灰纸面与靛蓝强调色" },
  { id: "moss", name: "苔绿", english: "Moss", hint: "苔纸底色与森林绿强调色" },
  { id: "celadon", name: "青瓷", english: "Celadon", hint: "青白纸面与湖绿强调色" },
  { id: "rose", name: "蔷薇", english: "Rose", hint: "淡粉纸面与莓红强调色" },
  { id: "mono", name: "石墨", english: "Mono", hint: "黑白灰的极简配色" },
];

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === "string" && THEME_PRESETS.some((preset) => preset.id === value);
}

export function getThemePreset(id: ThemeId): ThemePreset {
  return THEME_PRESETS.find((preset) => preset.id === id) ?? DEFAULT_THEME;
}
