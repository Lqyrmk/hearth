/** 项目书签色共 6 枚，按侧栏顺序循环分配。 */
export const PROJECT_TAG_COUNT = 6;

const PROJECT_TAG_CLASSES = [
  "text-tag-1",
  "text-tag-2",
  "text-tag-3",
  "text-tag-4",
  "text-tag-5",
  "text-tag-6",
] as const;

export type ProjectTagClass = (typeof PROJECT_TAG_CLASSES)[number];

/** 侧栏里的项目按顺序领取颜色，超过 6 个后从头循环。 */
export function projectTagClass(index: number): ProjectTagClass {
  const slot = ((Math.trunc(index) % PROJECT_TAG_COUNT) + PROJECT_TAG_COUNT) % PROJECT_TAG_COUNT;
  return PROJECT_TAG_CLASSES[slot] ?? PROJECT_TAG_CLASSES[0];
}
