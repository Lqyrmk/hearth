interface EmptyStateProps {
  title: string;
  hint?: string;
}

export function EmptyState({ title, hint }: EmptyStateProps) {
  return (
    <div className="anim-fade flex flex-col items-center justify-center gap-2 py-24 text-center">
      <div className="mb-1 flex h-9 items-end gap-[3px]" aria-hidden>
        {[0.25, 0.45, 0.7, 1, 0.55].map((height, index) => (
          <span
            key={index}
            className="w-[5px] rounded-full bg-line-strong"
            style={{ height: `${height * 100}%`, opacity: 0.5 + height * 0.4 }}
          />
        ))}
      </div>
      <p className="text-[13px] text-ink-soft">{title}</p>
      {hint ? <p className="text-[12px] text-ink-faint">{hint}</p> : null}
    </div>
  );
}
