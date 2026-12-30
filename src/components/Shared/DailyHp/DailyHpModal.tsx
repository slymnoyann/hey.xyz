import { DialogTitle } from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { memo } from "react";
import Confetti from "@/components/Shared/DailyHp/Confetti";
import DailyHpProgress from "@/components/Shared/DailyHp/DailyHpProgress";
import DailyHpTaskList from "@/components/Shared/DailyHp/DailyHpTaskList";
import NextClaimCountdown from "@/components/Shared/DailyHp/NextClaimCountdown";
import StampGrid from "@/components/Shared/DailyHp/StampGrid";
import Button from "@/components/Shared/UI/Button";
import Modal from "@/components/Shared/UI/Modal";
import { Caption } from "@/components/Shared/UI/Typography";
import cn from "@/helpers/cn";
import {
  type DailyHpCelebration,
  resolveCardEarnedHp,
  resolveClaimsToBonus
} from "@/helpers/dailyHpCard";
import { formatClockTime } from "@/helpers/datetime/formatClockTime";
import {
  DAILY_HP_TASK_ACTION_TYPES,
  type DailyHpClaimStatus,
  normalizeTasks
} from "@/helpers/supabase/dailyHpClaim";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";

interface DailyHpModalProps {
  celebration: DailyHpCelebration | null;
  isClaiming: boolean;
  isUnavailable: boolean;
  onClaim: () => void;
  onClose: () => void;
  open: boolean;
  status: DailyHpClaimStatus | null;
}

const DailyHpModal = ({
  celebration,
  isClaiming,
  isUnavailable,
  onClaim,
  onClose,
  open,
  status
}: DailyHpModalProps) => {
  const { t, locale } = useLocale();
  const { openComposeModal } = useNewPostModalStore();

  const progress = celebration ? celebration.step : (status?.progress ?? 0);
  const baseHp = status?.baseHp ?? 1;
  const cardCompleted = celebration
    ? celebration.cardCompleted
    : Boolean(status?.cardCompleted);
  const serverEarnedOnCard = status?.cardEarnedHp ?? 0;
  const earnedOnCard =
    serverEarnedOnCard > 0
      ? serverEarnedOnCard
      : resolveCardEarnedHp(progress, baseHp);
  const remainingToBonus = resolveClaimsToBonus(progress);
  const resetTime = formatClockTime(status?.nextResetAt ?? null, locale);
  const resetHint = resetTime
    ? formatTranslation(t("sidebar.dailyHpClaim.resetAt"), { time: resetTime })
    : null;

  const perTaskHp = status?.perTaskHp ?? baseHp;
  const dailyMaxHp =
    status?.dailyMaxHp ?? perTaskHp * DAILY_HP_TASK_ACTION_TYPES.length;
  const todayHp = status?.todayHp ?? 0;
  const claimableHp = status?.excluded ? 0 : (status?.claimableHp ?? 0);
  const tasks = status?.tasks ?? normalizeTasks(null);
  const openTaskCount = tasks.filter((task) => !task.done).length;

  const isReady = !celebration && !isUnavailable && Boolean(status);
  const isClaimAction =
    isReady &&
    status?.state === "claimable" &&
    claimableHp > 0 &&
    !status.excluded;
  // Open tasks are the way to more HP, whether or not today has a claim yet.
  const isComposeAction =
    isReady && !isClaimAction && !status?.excluded && openTaskCount > 0;
  // Only a finished claim earns the strip: while the claim is still open the
  // countdown would be answering "today or tomorrow" twice.
  const isClaimSettled =
    Boolean(celebration) || (Boolean(status?.claimed) && !isClaimAction);

  let title: string;
  let subtitle: string | null = null;

  if (celebration) {
    title = formatTranslation(
      t(
        celebration.cardCompleted
          ? "sidebar.dailyHpClaim.card.completedTitle"
          : "sidebar.dailyHpClaim.card.claimedTitle"
      ),
      { hp: celebration.earnedHp }
    );

    if (celebration.cardCompleted) {
      subtitle = t("sidebar.dailyHpClaim.card.completedSubtitle");
    } else if (celebration.topUp) {
      subtitle = t("sidebar.dailyHpClaim.card.topUpSubtitle");
    }
  } else if (isUnavailable || !status) {
    title = t("sidebar.dailyHpClaim.card.unavailableTitle");
    subtitle = t("sidebar.dailyHpClaim.card.unavailableSubtitle");
  } else if (status.excluded) {
    title = t("sidebar.dailyHpClaim.card.excludedTitle");
    subtitle = t("sidebar.dailyHpClaim.card.excludedSubtitle");
  } else if (isClaimAction) {
    title = formatTranslation(t("sidebar.dailyHpClaim.card.claimableTitle"), {
      hp: claimableHp
    });
    subtitle = status.claimed
      ? t("sidebar.dailyHpClaim.card.topUpHint")
      : status.nextStep === 7
        ? t("sidebar.dailyHpClaim.card.claimableBonusHint")
        : formatTranslation(t("sidebar.dailyHpClaim.card.claimableHint"), {
            remaining: Math.max(0, 7 - status.progress)
          });
  } else if (status.claimed) {
    title =
      openTaskCount === 0
        ? formatTranslation(t("sidebar.dailyHpClaim.maxedTitle"), {
            hp: todayHp
          })
        : t("sidebar.dailyHpClaim.card.todayTitle");
    subtitle =
      openTaskCount === 0
        ? cardCompleted
          ? t("sidebar.dailyHpClaim.card.completedSubtitle")
          : null
        : formatTranslation(t("sidebar.dailyHpClaim.moreTasksHint"), {
            hp: openTaskCount * perTaskHp
          });
  } else {
    title = t("sidebar.dailyHpClaim.card.notEligibleTitle");
    subtitle = formatTranslation(
      t("sidebar.dailyHpClaim.card.notEligibleSubtitle"),
      { hp: perTaskHp, max: dailyMaxHp }
    );
  }

  const handleCompose = () => {
    onClose();
    openComposeModal();
  };

  return (
    <Modal onClose={onClose} show={open} size="sm">
      <div className="relative overflow-hidden">
        {/* Confetti covers the whole sheet, above the content it celebrates. */}
        {celebration ? (
          <Confetti
            dense={celebration.cardCompleted}
            key={`${celebration.step}-${celebration.earnedHp}-${celebration.topUp ? "t" : "s"}`}
          />
        ) : null}
        <button
          aria-label={t("common.accessibility.close")}
          className="absolute top-3 right-3 z-local inline-flex size-9 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 ease-standard before:absolute before:-inset-1 before:content-[''] hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover"
          onClick={onClose}
          type="button"
        >
          <XMarkIcon aria-hidden className="size-icon-lg" />
        </button>

        <div className="px-5 pt-5 pb-5">
          {/* Side padding keeps a long title clear of the close button. */}
          <div className="px-6 text-center">
            <DialogTitle
              as="h2"
              className="text-balance font-bold text-2xl text-text-primary tracking-tight"
            >
              {title}
            </DialogTitle>
            {subtitle ? (
              <p className="mt-1 text-balance text-sm text-text-secondary">
                {subtitle}
              </p>
            ) : null}
            {!celebration && isClaimSettled && status ? (
              <div className="mt-1 space-y-0.5">
                <p className="text-sm text-text-secondary">
                  <NextClaimCountdown
                    receivedAtMs={status.receivedAtMs}
                    resetInSeconds={status.resetInSeconds}
                    variant="clock"
                  />
                </p>
                {resetHint ? <Caption>{resetHint}</Caption> : null}
              </div>
            ) : null}
          </div>

          {status && !status.excluded ? (
            <div className={cn(SURFACE_WELL_FRAMED_CLASS, "mt-3 p-3")}>
              <div className="mb-2">
                <DailyHpProgress status={status} />
              </div>
              <DailyHpTaskList
                onCompose={handleCompose}
                onTaskNavigate={onClose}
                perTaskHp={perTaskHp}
                tasks={tasks}
                variant="list"
              />
            </div>
          ) : null}

          <div className={cn(SURFACE_WELL_FRAMED_CLASS, "mt-3 p-3")}>
            <p className="text-center font-semibold text-sm text-text-primary">
              {formatTranslation(t("sidebar.dailyHpClaim.card.summary"), {
                hp: earnedOnCard,
                progress
              })}
            </p>
            <div className="mt-2">
              <StampGrid
                earnedHp={earnedOnCard}
                // A top-up pays the same day's stamp again; only a new stamp
                // replays the stamp-in.
                justFilledStep={
                  celebration && !celebration.topUp ? celebration.step : null
                }
                progress={progress}
              />
            </div>
            {isClaimSettled && !cardCompleted ? (
              <Caption className="mt-2 text-center">
                {remainingToBonus === 1
                  ? t("sidebar.dailyHpClaim.card.claimableHintOne")
                  : formatTranslation(
                      t("sidebar.dailyHpClaim.card.claimableHint"),
                      { remaining: remainingToBonus }
                    )}
              </Caption>
            ) : null}
          </div>
          {isClaimAction ? (
            <Button
              className="mt-3 w-full"
              glow
              loading={isClaiming}
              onClick={onClaim}
              size="md"
              type="button"
            >
              {formatTranslation(t("sidebar.dailyHpClaim.card.claimButton"), {
                hp: claimableHp
              })}
            </Button>
          ) : null}

          {isComposeAction ? (
            <Button
              className="mt-3 w-full"
              glow
              onClick={handleCompose}
              size="md"
              type="button"
            >
              {t("sidebar.dailyHpClaim.card.composeButton")}
            </Button>
          ) : null}
        </div>
      </div>
    </Modal>
  );
};

export default memo(DailyHpModal);
