import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";
import { SURFACE_WELL_CLASS } from "@/helpers/surfaceLayers";

const PLACEHOLDER_CARD_SLOTS = [0, 1, 2, 3];

/**
 * Holds the suggested-groups row open while its lazy chunk loads.
 *
 * The row is injected after the first feed post; with a `null` fallback it
 * popped in at full height and pushed every post below it down (CLS 0.12 on
 * phones, 0.19 at 1024px on the guest home feed, Nov 2026). The carousel always
 * renders once loaded (it falls back to the static group list), so reserving
 * the space never leaves an empty gap. The carousel's own
 * `contain-intrinsic-size` uses the same heights, so an off-screen (skipped)
 * row does not resize when it scrolls into view.
 *
 * Measured row heights (Turkish locale): 326px at 375px wide, 339px at 768px,
 * 349px at 1024px. Re-measure together with SuggestedGroupsCarousel's chrome.
 */
const SuggestedGroupsCarouselPlaceholder = () => (
  <div
    aria-busy="true"
    aria-hidden
    className="h-[20.375rem] w-full overflow-hidden border-border-subtle border-b bg-surface-canvas py-4 md:h-[21.1875rem] md:py-5 lg:h-[21.8125rem]"
  >
    <div className="mb-3 space-y-2 px-4 sm:px-5 md:mb-4">
      <Skeleton className="h-5 w-44 rounded" />
      <Skeleton className="h-3.5 w-64 max-w-[85%] rounded" />
    </div>
    <div className="flex gap-3 overflow-hidden px-4 sm:px-5 md:gap-4">
      {PLACEHOLDER_CARD_SLOTS.map((slot) => (
        <div
          className="flex w-[140px] shrink-0 flex-col md:w-[156px] lg:w-[168px]"
          key={slot}
        >
          <div
            className={cn(
              "relative aspect-square w-full overflow-hidden",
              SURFACE_WELL_CLASS
            )}
          >
            <Skeleton className="size-full rounded-none" />
            <Skeleton className="absolute bottom-2 left-2 size-11 rounded-full ring-2 ring-surface-canvas" />
          </div>
          <Skeleton className="mt-2 h-4 w-3/4 rounded" />
          <Skeleton className="mt-1.5 h-9 w-full rounded-full sm:h-11" />
        </div>
      ))}
    </div>
  </div>
);

export default SuggestedGroupsCarouselPlaceholder;
