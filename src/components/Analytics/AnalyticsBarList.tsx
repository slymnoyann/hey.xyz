import type { ReactNode } from "react";
import cn from "@/helpers/cn";

export interface AnalyticsBarItem {
  icon?: ReactNode;
  key: string;
  label: string;
  value: number;
  valueLabel: string;
}

/** Labelled horizontal bars in one hue; the longest one is the maximum. */
const AnalyticsBarList = ({
  items,
  title,
  note
}: {
  items: AnalyticsBarItem[];
  note?: string;
  title: string;
}) => {
  const max = Math.max(...items.map((item) => item.value), 0);

  return (
    <section className="px-4 py-4 sm:px-5">
      <h2 className="font-semibold text-sm text-text-primary">{title}</h2>
      {note ? (
        <p className="mt-0.5 text-text-secondary text-xs">{note}</p>
      ) : null}
      <ul className="mt-3 space-y-2.5">
        {items.map((item) => {
          const isTop = max > 0 && item.value === max;

          return (
            <li key={item.key}>
              <div className="flex items-center gap-2 text-sm">
                {item.icon ? (
                  <span className="flex size-4 shrink-0 items-center justify-center text-text-secondary">
                    {item.icon}
                  </span>
                ) : null}
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate",
                    isTop
                      ? "font-semibold text-text-primary"
                      : "text-text-secondary"
                  )}
                >
                  {item.label}
                </span>
                <span className="shrink-0 font-semibold text-text-primary tabular-nums">
                  {item.valueLabel}
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface-inset">
                <div
                  className={cn(
                    "h-full rounded-full bg-brand-500",
                    isTop ? null : "opacity-50"
                  )}
                  style={{
                    width: max > 0 ? `${(item.value / max) * 100}%` : 0
                  }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
};

export default AnalyticsBarList;
