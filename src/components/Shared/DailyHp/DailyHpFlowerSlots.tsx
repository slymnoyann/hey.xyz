import cn from "@/helpers/cn";

/** Six petals around a centre: the Hey mark reduced to a slot glyph. */
const PETALS = [0, 60, 120, 180, 240, 300].map((degrees) => {
  const radians = (degrees * Math.PI) / 180;
  return { cx: 12 + 6.9 * Math.cos(radians), cy: 12 + 6.9 * Math.sin(radians) };
});

type SlotState = "paid" | "done" | "open";

const FlowerGlyph = ({ state }: { state: SlotState }) => (
  <svg
    aria-hidden="true"
    className={cn(
      "size-5 shrink-0 transition-colors duration-150 ease-standard",
      state === "paid"
        ? "fill-brand-500 text-brand-500"
        : state === "done"
          ? "fill-brand-300 text-brand-300 dark:fill-brand-500/40 dark:text-brand-500/40"
          : "fill-surface-inset text-border-default"
    )}
    viewBox="0 0 24 24"
  >
    {PETALS.map(({ cx, cy }) => (
      <circle cx={cx} cy={cy} key={`${cx}-${cy}`} r={4.5} />
    ))}
    <circle cx={12} cy={12} r={5} />
  </svg>
);

/**
 * Today's tasks as one flower per slot, filled from the left: paid first,
 * then done-but-unclaimed, then open. Progress reads as pieces collected
 * rather than a bar creeping along.
 */
const DailyHpFlowerSlots = ({
  done,
  paid,
  total
}: {
  done: number;
  paid: number;
  total: number;
}) => (
  <div aria-hidden className="flex shrink-0 items-center gap-0.5">
    {Array.from({ length: total }, (_, index) => (
      <FlowerGlyph
        key={`slot-${index}`}
        state={index < paid ? "paid" : index < done ? "done" : "open"}
      />
    ))}
  </div>
);

export default DailyHpFlowerSlots;
