import { memo } from "react";
import StampTile from "@/components/Shared/DailyHp/StampTile";
import {
  DAILY_HP_BONUS_HP,
  resolveStampTileStates
} from "@/helpers/dailyHpCard";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

interface StampGridProps {
  earnedHp: number;
  justFilledStep: number | null;
  progress: number;
}

const StampGrid = ({ earnedHp, justFilledStep, progress }: StampGridProps) => {
  const { t } = useLocale();
  const states = resolveStampTileStates(progress, justFilledStep);
  // The seventh stamp pays the day's tasks plus a flat bonus; the tile shows
  // the bonus alone because the task part depends on the day.
  const bonusHp = DAILY_HP_BONUS_HP;
  const tiles = states.map((state, index) => (
    <StampTile
      bonusHp={bonusHp}
      isBonus={index === states.length - 1}
      key={`daily-hp-step-${index + 1}`}
      state={state}
    />
  ));

  return (
    <div
      aria-label={formatTranslation(t("sidebar.dailyHpClaim.card.summary"), {
        hp: earnedHp,
        progress
      })}
      className="space-y-2"
      role="img"
    >
      {/* One row of seven keeps the sheet short enough to show its action. */}
      <div className="grid grid-cols-7 gap-1.5">{tiles}</div>
    </div>
  );
};

export default memo(StampGrid);
