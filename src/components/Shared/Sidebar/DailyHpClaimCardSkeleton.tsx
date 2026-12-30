import { TextBar, TextBars } from "@/components/Shared/Shimmer/TextBars";
import Skeleton from "@/components/Shared/Skeleton";
import cn from "@/helpers/cn";
import { SIDEBAR_CARD_BODY_CLASS } from "@/helpers/designSystem";
import { DAILY_HP_TASK_ACTION_TYPES } from "@/helpers/supabase/dailyHpClaim";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

/**
 * The daily HP card before its status lands: title row, flower slots with
 * their two caption lines, then the two-column task chips. Kept apart from
 * the card so page shimmers can reserve the slot without its chunk.
 */
const DailyHpClaimCardSkeleton = () => {
  const { t } = useLocale();

  return (
    <div aria-hidden className={cn(SURFACE_CARD_CLASS, "overflow-hidden")}>
      <div className={SIDEBAR_CARD_BODY_CLASS}>
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-3.5 w-28 rounded-full" />
          <Skeleton className="h-5 w-10 rounded-full" />
        </div>
        {/* DailyHpProgress: count + five flower slots, then two caption lines. */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-3 w-16 rounded-full" />
            <div className="flex items-center gap-0.5">
              {DAILY_HP_TASK_ACTION_TYPES.map((slot) => (
                <Skeleton
                  className="size-5 rounded-full"
                  key={`flower-${slot}`}
                />
              ))}
            </div>
          </div>
          <TextBars className="text-pretty text-xs tabular-nums">
            {formatTranslation(t("experience.hpSplit"), {
              claimable: 0,
              earned: 0,
              taskHp: 0
            })}
          </TextBars>
          <TextBar barClassName="w-1/2" className="text-xs" />
        </div>
        {/* DailyHpTaskList compact: two-column chips, an odd last one spans. */}
        <div className="grid grid-cols-2 gap-1.5">
          {DAILY_HP_TASK_ACTION_TYPES.map((slot, index) => (
            <Skeleton
              className={cn(
                "h-6 rounded-well",
                DAILY_HP_TASK_ACTION_TYPES.length % 2 === 1 &&
                  index === DAILY_HP_TASK_ACTION_TYPES.length - 1 &&
                  "col-span-2"
              )}
              key={`task-${slot}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default DailyHpClaimCardSkeleton;
