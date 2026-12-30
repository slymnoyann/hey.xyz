import { CheckIcon } from "@heroicons/react/24/outline";
import Spinner from "@/components/Shared/UI/Spinner";
import cn from "@/helpers/cn";
import type { SheetStep } from "@/helpers/tokenizedStockTrade/tradeProgress";

interface SheetStepsProps<Key extends string> {
  /** Names the list for assistive tech; the phase heading carries the status. */
  label: string;
  labels: Record<Key, string>;
  steps: SheetStep<Key>[];
}

/**
 * Every marker is one size, so the connector line below it lands in the same
 * column whether the step is settled, in flight, or still to come.
 */
const MARKER_CLASS =
  "flex size-5 shrink-0 items-center justify-center rounded-full";

/**
 * A vertical stepper rather than a row of dots: the labels are full sentences in
 * several locales, and the modal is only `max-w-sm` wide.
 */
const SheetSteps = <Key extends string>({
  label,
  labels,
  steps
}: SheetStepsProps<Key>) => (
  <ol aria-label={label} className="mx-0 list-none p-0">
    {steps.map((step, index) => {
      const isLast = index === steps.length - 1;

      return (
        <li
          aria-current={step.state === "active" ? "step" : undefined}
          className="flex gap-2.5"
          key={step.key}
        >
          <span aria-hidden className="flex shrink-0 flex-col items-center">
            {step.state === "done" ? (
              <span className={cn(MARKER_CLASS, "bg-success-500 text-white")}>
                <CheckIcon className="size-icon-2xs" strokeWidth={3} />
              </span>
            ) : step.state === "active" ? (
              // The spinner is wider than a marker; its box is not.
              <span className={MARKER_CLASS}>
                <Spinner size="sm" />
              </span>
            ) : (
              <span
                className={cn(MARKER_CLASS, "border border-border-strong")}
              />
            )}
            {isLast ? null : (
              <span
                className={cn(
                  "w-px grow",
                  step.state === "done"
                    ? "bg-success-500/40"
                    : "bg-border-default"
                )}
              />
            )}
          </span>
          <span
            className={cn(
              "min-w-0 text-sm",
              isLast ? "" : "pb-3",
              step.state === "pending"
                ? "text-text-tertiary"
                : step.state === "active"
                  ? "font-semibold text-text-primary"
                  : "text-text-secondary"
            )}
          >
            {labels[step.key]}
          </span>
        </li>
      );
    })}
  </ol>
);

export default SheetSteps;
