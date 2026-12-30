import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps) {
  return {
    viewBox: "0 0 16 16",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.4,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    ...props,
  };
}

export function IconPlus(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 3.5v9M3.5 8h9" />
    </svg>
  );
}

export function IconMinus(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 8h9" />
    </svg>
  );
}

export function IconSquare(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="4" width="8" height="8" rx="1.2" />
    </svg>
  );
}

export function IconRestore(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="4" y="4" width="8" height="8" rx="1.2" />
      <rect x="2.2" y="2.2" width="8" height="8" rx="1.2" />
    </svg>
  );
}

export function IconClose(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.2 8.2 6.4 11.4 12.8 4.8" />
    </svg>
  );
}

export function IconInfo(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="8" r="5.8" />
      <path d="M8 7.3v4M8 5.1v.2" />
    </svg>
  );
}

export function IconAlert(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="8" r="5.8" />
      <path d="M8 4.8v3.8M8 10.9v.2" />
    </svg>
  );
}

export function IconCalendar(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
      <path d="M2.5 6.5h11M5.5 2.5v2M10.5 2.5v2" />
    </svg>
  );
}

export function IconPalette(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M8 2.2a5.8 5.8 0 1 0 0 11.6c.9 0 1.4-.5 1.4-1.2 0-.4-.2-.7-.4-1-.2-.3-.3-.5-.3-.8 0-.6.5-1 1.1-1h1.2a2.8 2.8 0 0 0 2.8-2.8c0-2.7-2.6-4.8-5.8-4.8Z" />
      <circle cx="5.2" cy="7" r=".7" fill="currentColor" stroke="none" />
      <circle cx="7.5" cy="4.9" r=".7" fill="currentColor" stroke="none" />
      <circle cx="10.3" cy="5.7" r=".7" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconChevronRight(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6.5 4.5 10 8l-3.5 3.5" />
    </svg>
  );
}

export function IconChevronLeft(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9.5 4.5 6 8l3.5 3.5" />
    </svg>
  );
}

export function IconChevronDown(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4.5 6.5 8 10l3.5-3.5" />
    </svg>
  );
}

export function IconSun(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="8" r="3" />
      <path d="M8 1.6v1.2M8 13.2v1.2M1.6 8h1.2M13.2 8h1.2M3.5 3.5l.9.9M11.6 11.6l.9.9M12.5 3.5l-.9.9M4.4 11.6l-.9.9" />
    </svg>
  );
}

export function IconMoon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M13 9.4A5.2 5.2 0 0 1 6.6 3a5.2 5.2 0 1 0 6.4 6.4Z" />
    </svg>
  );
}

export function IconMonitor(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="2" y="3" width="12" height="8" rx="1.6" />
      <path d="M6 13h4M8 11v2" />
    </svg>
  );
}

export function IconTrash(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.2 4.5h9.6M6.4 4.5V3.2h3.2v1.3M4.6 4.5l.6 8.3h5.6l.6-8.3" />
    </svg>
  );
}

export function IconPencil(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M10.8 2.8l2.4 2.4M3 13l.6-2.9 7.1-7.1a1 1 0 0 1 1.4 0l.9.9a1 1 0 0 1 0 1.4L5.9 12.4 3 13Z" />
    </svg>
  );
}

/** 随机选色用的骰子。 */
export function IconDice(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="2.6" y="2.6" width="10.8" height="10.8" rx="2.4" />
      <circle cx="5.7" cy="5.7" r=".8" fill="currentColor" stroke="none" />
      <circle cx="8" cy="8" r=".8" fill="currentColor" stroke="none" />
      <circle cx="10.3" cy="10.3" r=".8" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconCopy(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="5.5" y="5.5" width="8" height="8" rx="1.6" />
      <path d="M10.5 5.5V4.1a1.6 1.6 0 0 0-1.6-1.6H4.1a1.6 1.6 0 0 0-1.6 1.6v4.8a1.6 1.6 0 0 0 1.6 1.6h1.4" />
    </svg>
  );
}

/** 项目书签：底部带缺口的小旗标，填充 currentColor。 */
export function IconBookmark(props: IconProps) {
  return (
    <svg viewBox="0 0 8 11" fill="currentColor" {...props}>
      <path d="M1 0h6a1 1 0 0 1 1 1v9.4L4 7.9 0 10.4V1a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

/** 品牌符号：一小簇火苗。 */
export function IconFlame(props: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" {...props}>
      <path d="M8.1 1.4c.9 1.6.4 2.7-.4 3.8-.8 1-1.8 2-1.8 3.6 0 1 .5 1.8 1.2 2.3-.2-1.3.3-2.3 1.2-3.1.2 1.2 1 1.8 1.7 2.4.6.5 1 1 1 1.9 0 .4-.1.8-.3 1.1 1.6-.6 2.8-2.2 2.8-4.1 0-3.6-3.3-5.1-5.4-7.9Z" />
      <path d="M5.3 12.8a3.3 3.3 0 0 0 5.9.9c-1.3.4-2.6-.2-3.1-1.4-.3-.7-.2-1.4.1-2-.9.4-2.9 1.6-2.9 2.5Z" opacity=".55" />
    </svg>
  );
}
