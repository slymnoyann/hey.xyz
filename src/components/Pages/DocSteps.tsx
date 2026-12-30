import { memo, type ReactNode } from "react";

/**
 * A short process as numbered steps joined by a line, so the order reads at a
 * glance instead of hiding in a bullet list.
 */
const DocSteps = ({ steps }: { steps: ReactNode[] }) => (
  <ol className="!list-none !pl-0 relative space-y-0">
    {steps.map((step, index) => (
      <li
        className="!list-none !pl-0 !mt-0 relative flex gap-4 pb-5 last:pb-0"
        key={index}
      >
        {index < steps.length - 1 ? (
          <span
            aria-hidden
            className="absolute top-8 bottom-0 left-[0.9375rem] w-px bg-border-default"
          />
        ) : null}
        <span className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-500/10 font-semibold text-brand-text text-sm tabular-nums">
          {index + 1}
        </span>
        <div className="min-w-0 flex-1 pt-1 text-text-secondary leading-relaxed">
          {step}
        </div>
      </li>
    ))}
  </ol>
);

export default memo(DocSteps);
