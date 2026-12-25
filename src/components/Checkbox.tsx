import { cn } from "@/lib/cn";

interface CheckboxProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}

/** 手写的圆形勾选框：比原生 input 更容易做出"落笔"的质感。 */
export function Checkbox({ checked, onChange, label }: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label ?? (checked ? "标记为未完成" : "标记为已完成")}
      onClick={(event) => {
        event.stopPropagation();
        onChange(!checked);
      }}
      className={cn(
        "mt-[3px] grid size-[17px] shrink-0 place-items-center rounded-full border transition-[background-color,border-color,transform] duration-150 active:scale-90",
        checked
          ? "border-ember bg-ember text-on-ember"
          : "border-line-strong hover:border-ember hover:bg-ember-soft",
      )}
    >
      {checked ? (
        <svg
          viewBox="0 0 12 12"
          className="size-[9px]"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.1}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M2.3 6.4 4.7 8.8 9.8 3.4" className="check-path" />
        </svg>
      ) : null}
    </button>
  );
}
