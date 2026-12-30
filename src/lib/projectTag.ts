import type { ProjectColor } from "@/domain/types";

/** 存进数据库的是 "tag-1".."tag-6" 这类 token，这里映射成完整的 Tailwind 类名。 */
const PROJECT_TAG_CLASSES = {
  "tag-1": "text-tag-1",
  "tag-2": "text-tag-2",
  "tag-3": "text-tag-3",
  "tag-4": "text-tag-4",
  "tag-5": "text-tag-5",
  "tag-6": "text-tag-6",
} as const;

export type ProjectTagClass = (typeof PROJECT_TAG_CLASSES)[ProjectColor];

export function projectTagClass(color: ProjectColor): ProjectTagClass {
  return PROJECT_TAG_CLASSES[color] ?? PROJECT_TAG_CLASSES["tag-1"];
}

/** 颜色选点用实心背景；与书签共用同一组 --tag-* token。 */
const PROJECT_SWATCH_CLASSES = {
  "tag-1": "bg-tag-1",
  "tag-2": "bg-tag-2",
  "tag-3": "bg-tag-3",
  "tag-4": "bg-tag-4",
  "tag-5": "bg-tag-5",
  "tag-6": "bg-tag-6",
} as const;

export type ProjectSwatchClass = (typeof PROJECT_SWATCH_CLASSES)[ProjectColor];

export function projectSwatchClass(color: ProjectColor): ProjectSwatchClass {
  return PROJECT_SWATCH_CLASSES[color] ?? PROJECT_SWATCH_CLASSES["tag-1"];
}
