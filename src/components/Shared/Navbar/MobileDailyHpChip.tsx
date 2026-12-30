import { GiftIcon } from "@heroicons/react/24/outline";
import { lazy, memo, Suspense, useCallback, useState } from "react";
import cn from "@/helpers/cn";
import type { DailyHpCelebration } from "@/helpers/dailyHpCard";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import type { DailyHpClaimStatus } from "@/helpers/supabase/dailyHpClaim";
import useDailyHpClaim from "@/hooks/useDailyHpClaim";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

const loadDailyHpModal = () =>
  import("@/components/Shared/DailyHp/DailyHpModal");

const DailyHpModal = lazy(loadDailyHpModal);

const MobileDailyHpChip = () => {
  const { t } = useLocale();
  const { claim, isClaiming, isUnavailable, status } = useDailyHpClaim();
  const [hasOpenedModal, setHasOpenedModal] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [frozenStatus, setFrozenStatus] = useState<DailyHpClaimStatus | null>(
    null
  );
  const [celebration, setCelebration] = useState<DailyHpCelebration | null>(
    null
  );

  const handleOpen = useCallback(() => {
    hapticSelection();
    void loadDailyHpModal();
    setCelebration(null);
    setHasOpenedModal(true);
    setIsModalOpen(true);
  }, []);

  const handleClose = useCallback(() => {
    setIsModalOpen(false);
    setCelebration(null);
  }, []);

  const handleClaim = useCallback(async () => {
    setFrozenStatus(status);
    const data = await claim();
    setFrozenStatus(null);

    if (!data) {
      return;
    }

    if (data.justClaimed) {
      setCelebration({
        cardCompleted: data.cardCompleted,
        earnedHp: data.earnedHp,
        step: data.step,
        topUp: data.topUp
      });
      return;
    }

    setCelebration(null);
  }, [claim, status]);

  if (!status || status.excluded) {
    return <div aria-hidden className="size-8" />;
  }

  const claimableHp = status.state === "claimable" ? status.claimableHp : 0;
  const isClaimable = claimableHp > 0;
  const label = isClaimable
    ? `+${claimableHp} HP`
    : formatTranslation(t("sidebar.dailyHpClaim.card.progress"), {
        progress: status.progress
      });

  return (
    <>
      <button
        aria-label={t("sidebar.dailyHpClaim.card.cardAria")}
        className={cn(
          FOCUS_RING_CLASS,
          "mr-1 inline-flex min-h-8 shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 font-semibold text-xs tabular-nums transition-colors duration-150 ease-standard",
          isClaimable
            ? "border-brand-500/30 bg-surface-selected text-brand-text"
            : "border-border-default bg-surface-raised text-text-primary hover:bg-surface-hover"
        )}
        onClick={handleOpen}
        type="button"
      >
        <GiftIcon
          aria-hidden
          className="size-icon-xs shrink-0 text-brand-text"
        />
        <span>{label}</span>
      </button>
      {hasOpenedModal ? (
        <Suspense fallback={null}>
          <DailyHpModal
            celebration={celebration}
            isClaiming={isClaiming}
            isUnavailable={isUnavailable}
            onClaim={() => {
              void handleClaim();
            }}
            onClose={handleClose}
            open={isModalOpen}
            status={frozenStatus ?? status}
          />
        </Suspense>
      ) : null}
    </>
  );
};

export default memo(MobileDailyHpChip);
