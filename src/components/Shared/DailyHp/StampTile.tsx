import { GiftIcon } from "@heroicons/react/24/outline";
import { memo } from "react";
import HpStampCheck from "@/components/Shared/DailyHp/HpStampCheck";
import cn from "@/helpers/cn";
import type { DailyHpStampState } from "@/helpers/dailyHpCard";

interface StampTileProps {
  bonusHp: number;
  isBonus: boolean;
  state: DailyHpStampState;
}

const StampTile = ({ bonusHp, isBonus, state }: StampTileProps) => {
  const isFilled = state === "filled" || state === "justFilled";
  const isNext = state === "next";

  return (
    <div
      className={cn(
        "relative flex h-14 min-w-0 items-center justify-center rounded-control border bg-surface-chrome",
        isBonus && isFilled ? "border-brand-500" : "border-border-default",
        isNext && "border-border-strong"
      )}
    >
      {isFilled ? (
        <HpStampCheck
          className={cn("size-7", state === "justFilled" && "hp-stamp-in")}
        />
      ) : null}

      {isNext && !isBonus ? (
        <span className="flex size-7 items-center justify-center rounded-full border-2 border-brand-500 border-dashed" />
      ) : null}

      {isNext && isBonus ? (
        <span className="flex flex-col items-center gap-0.5">
          <GiftIcon aria-hidden className="size-icon-md text-brand-text" />
          <span className="whitespace-nowrap font-semibold text-brand-text text-xs tabular-nums leading-none">
            +{bonusHp} HP
          </span>
        </span>
      ) : null}

      {state === "empty" && !isBonus ? (
        <span aria-hidden className="size-5 rounded-full bg-surface-inset" />
      ) : null}

      {state === "empty" && isBonus ? (
        <span className="flex flex-col items-center gap-0.5">
          <GiftIcon aria-hidden className="size-icon-md text-text-secondary" />
          <span className="whitespace-nowrap font-semibold text-text-secondary text-xs tabular-nums leading-none">
            +{bonusHp} HP
          </span>
        </span>
      ) : null}
    </div>
  );
};

export default memo(StampTile);
