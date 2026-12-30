import { ChevronRightIcon } from "@heroicons/react/24/outline";
import {
  type KeyboardEvent,
  lazy,
  type MouseEvent,
  memo,
  Suspense,
  useState
} from "react";
import { Link } from "react-router";
import DailyHpProgress from "@/components/Shared/DailyHp/DailyHpProgress";
import DailyHpTaskList from "@/components/Shared/DailyHp/DailyHpTaskList";
import NextClaimCountdown from "@/components/Shared/DailyHp/NextClaimCountdown";
import DailyHpClaimCardSkeleton from "@/components/Shared/Sidebar/DailyHpClaimCardSkeleton";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import { Caption } from "@/components/Shared/UI/Typography";
import cn from "@/helpers/cn";
import type { DailyHpCelebration } from "@/helpers/dailyHpCard";
import { formatClockTime } from "@/helpers/datetime/formatClockTime";
import {
  INTERACTIVE_CURSOR_CLASS,
  SIDEBAR_CARD_BODY_CLASS,
  SIDEBAR_CARD_TITLE_CLASS
} from "@/helpers/designSystem";
import {
  DAILY_HP_TASK_ACTION_TYPES,
  type DailyHpClaimStatus,
  normalizeTasks
} from "@/helpers/supabase/dailyHpClaim";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import useDailyHpClaim from "@/hooks/useDailyHpClaim";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

const loadDailyHpModal = () =>
  import("@/components/Shared/DailyHp/DailyHpModal");

const DailyHpModal = lazy(loadDailyHpModal);

/**
 * `sidebar` is the right-rail panel (border + panel radius).
 * `feed` is the narrow-viewport insert: the row owns the divider and padding, so
 * the card renders as a plain feed surface and can collapse to nothing.
 */
type DailyHpClaimCardVariant = "sidebar" | "feed";

interface DailyHpClaimCardProps {
  variant?: DailyHpClaimCardVariant;
}

interface HpCountBadgeProps {
  progress: number;
}

const HpCountBadge = ({ progress }: HpCountBadgeProps) => {
  const { t } = useLocale();

  return (
    <span className="shrink-0 rounded-full bg-surface-inset px-2 py-0.5 font-semibold text-text-secondary text-xs tabular-nums">
      {formatTranslation(t("sidebar.dailyHpClaim.card.progress"), { progress })}
    </span>
  );
};

const DailyHpClaimCard = ({ variant = "sidebar" }: DailyHpClaimCardProps) => {
  const { t, locale } = useLocale();
  const { claim, isClaiming, isLoading, isUnavailable, status } =
    useDailyHpClaim();
  const [celebration, setCelebration] = useState<DailyHpCelebration | null>(
    null
  );
  const [hasOpenedModal, setHasOpenedModal] = useState(false);
  const [frozenStatus, setFrozenStatus] = useState<DailyHpClaimStatus | null>(
    null
  );
  const [isModalOpen, setIsModalOpen] = useState(false);

  // A feed insert must never reserve an empty stripe, and it has nothing to say
  // to a signed-out reader. The sidebar keeps its own always-visible behaviour.
  if (variant === "feed" && !status) {
    return null;
  }

  // Structured shimmer matching the real card layout so route changes never
  // flash a hollow white box before the daily HP status resolves.
  if (variant === "sidebar" && isLoading && !status) {
    return <DailyHpClaimCardSkeleton />;
  }

  const isClaimed = Boolean(status?.claimed);
  const isExcluded = Boolean(status?.excluded);
  const isUltra = Boolean(status?.isUltra);
  const perTaskHp = status?.perTaskHp ?? 1;
  const dailyMaxHp =
    status?.dailyMaxHp ?? perTaskHp * DAILY_HP_TASK_ACTION_TYPES.length;
  // `claimableHp` already includes the Ultra multiplier and the +7 on a seventh
  // stamp, so every "+N HP" string is formatted rather than hardcoded.
  const claimableHp = isExcluded ? 0 : (status?.claimableHp ?? 0);
  const isClaimable = claimableHp > 0 && status?.state === "claimable";
  const tasks = status?.tasks ?? normalizeTasks(null);
  const openTaskCount = tasks.filter((task) => !task.done).length;
  const isDayMaxed = openTaskCount === 0 && !isClaimable;
  const progress = status?.progress ?? 0;
  // `bonusHp` is the bonus attached to the *next* stamp, so it only lights up
  // the seventh one. A completed card already reset it to zero.
  const isBonusNext = Boolean(status?.bonusHp) && !status?.cardCompleted;
  const resetTime = formatClockTime(status?.nextResetAt ?? null, locale);
  const lockedDescription = isExcluded
    ? t("sidebar.dailyHpClaim.excludedDescription")
    : isUnavailable
      ? t("sidebar.dailyHpClaim.unavailableDescription")
      : formatTranslation(t("sidebar.dailyHpClaim.ineligibleDescription"), {
          hp: perTaskHp,
          max: dailyMaxHp
        });

  const openModal = () => {
    if (!status && !celebration) {
      return;
    }

    void loadDailyHpModal();
    setHasOpenedModal(true);
    setCelebration(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setCelebration(null);
  };

  const handleClaim = async (event?: MouseEvent<HTMLButtonElement>) => {
    event?.stopPropagation();
    // The modal keeps showing the pre-claim card until the answer lands, then
    // switches once to the celebration. Without this it flipped twice: the
    // optimistic "claimed" state first, the celebration a moment later.
    setFrozenStatus(status);
    void loadDailyHpModal();
    const data = await claim();

    setFrozenStatus(null);

    if (!data) {
      return;
    }

    setHasOpenedModal(true);
    setIsModalOpen(true);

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
  };

  const handleCardKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) {
      return;
    }

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openModal();
    }
  };

  const resetStrip = (
    <Caption className="text-pretty leading-snug">
      {resetTime ? (
        <span className="sr-only">
          {formatTranslation(t("sidebar.dailyHpClaim.resetAt"), {
            time: resetTime
          })}
        </span>
      ) : null}
      <span aria-hidden>
        <NextClaimCountdown
          receivedAtMs={status?.receivedAtMs ?? null}
          resetInSeconds={status?.resetInSeconds ?? null}
        />
      </span>
      <span aria-hidden> · </span>
      <span className={cn(isBonusNext && "font-semibold text-text-primary")}>
        {isBonusNext
          ? `${formatTranslation(t("sidebar.dailyHpClaim.card.tomorrowBonus"), {
              hp: status?.bonusHp ?? 0
            })} · `
          : null}
        {formatTranslation(t("experience.tomorrowCap"), { max: dailyMaxHp })}
      </span>
    </Caption>
  );

  // The task chips already say what each action pays, so a sentence is only
  // needed when the card cannot show them, or to point at the open tasks
  // after today's claim.
  let headline: string | null = null;

  if (!status || isUnavailable || isExcluded) {
    headline = lockedDescription;
  } else if (isClaimed && !isClaimable && !isDayMaxed) {
    headline = formatTranslation(t("sidebar.dailyHpClaim.moreTasksHint"), {
      hp: openTaskCount * perTaskHp
    });
  }

  const body = (
    <>
      <div className="flex items-center justify-between gap-2">
        <h2 className={cn("min-w-0 truncate", SIDEBAR_CARD_TITLE_CLASS)}>
          {t("sidebar.dailyHpClaim.title")}
        </h2>
        <div className="flex shrink-0 items-center gap-1">
          {isClaimable ? (
            <span className="rounded-full bg-surface-selected px-2 py-0.5 font-semibold text-brand-text text-xs tabular-nums">
              +{claimableHp} HP
            </span>
          ) : null}
          {status ? <HpCountBadge progress={progress} /> : null}
          <ChevronRightIcon
            aria-hidden
            className="size-icon-xs shrink-0 text-text-tertiary transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-text-secondary"
          />
        </div>
      </div>

      {status && !isExcluded ? <DailyHpProgress status={status} /> : null}

      {status && !isExcluded ? (
        <DailyHpTaskList perTaskHp={perTaskHp} tasks={tasks} />
      ) : null}

      {headline ? (
        <Caption className="text-pretty leading-snug">{headline}</Caption>
      ) : null}

      {isClaimable ? (
        <Button
          className="w-full border-brand-500/35 bg-brand-500/[0.09] font-semibold text-brand-text hover:border-brand-500/50 hover:bg-brand-500/[0.15] dark:bg-brand-500/15 dark:hover:bg-brand-500/25"
          loading={isClaiming}
          onClick={handleClaim}
          outline
          size="sm"
          type="button"
        >
          {isClaiming
            ? t("sidebar.dailyHpClaim.claiming")
            : formatTranslation(t("sidebar.dailyHpClaim.cta"), {
                hp: claimableHp
              })}
        </Button>
      ) : null}

      {isClaimed && !isClaimable ? resetStrip : null}

      {/* Shown once today's claim is in, so the empty card stays short. */}
      {isClaimed && !isClaimable && !isUltra && !isExcluded ? (
        <Link
          className="group/ultra flex min-h-10 w-full items-center gap-2 rounded-full border border-brand-500/25 bg-brand-500/[0.07] px-3.5 py-2 font-semibold text-brand-text text-xs leading-snug outline-none transition-colors duration-150 ease-standard hover:border-brand-500/40 hover:bg-brand-500/[0.12] focus-visible:border-brand-500/50 dark:bg-brand-500/15 dark:hover:bg-brand-500/20"
          onClick={(event) => event.stopPropagation()}
          to="/premium"
        >
          <span className="min-w-0 flex-1 text-pretty">
            {t("sidebar.dailyHpClaim.ultraNudge")}
          </span>
          <ChevronRightIcon
            aria-hidden
            className="size-icon-xs shrink-0 transition-transform duration-150 group-hover/ultra:translate-x-0.5"
          />
        </Link>
      ) : null}
    </>
  );

  const modal = hasOpenedModal ? (
    <Suspense fallback={null}>
      <DailyHpModal
        celebration={celebration}
        isClaiming={isClaiming}
        isUnavailable={isUnavailable}
        onClaim={() => {
          void handleClaim();
        }}
        onClose={closeModal}
        open={isModalOpen}
        status={frozenStatus ?? status}
      />
    </Suspense>
  ) : null;

  const interactiveProps = {
    "aria-expanded": isModalOpen,
    "aria-haspopup": "dialog" as const,
    "aria-label": t("sidebar.dailyHpClaim.card.cardAria"),
    onClick: openModal,
    onKeyDown: handleCardKeyDown,
    onPointerEnter: () => {
      void loadDailyHpModal();
    },
    role: "button",
    tabIndex: 0
  };

  if (variant === "feed") {
    return (
      <>
        <div
          aria-live="polite"
          className={cn(
            "w-full min-w-0 px-4 py-4 outline-none sm:px-5",
            "transition-colors duration-150 ease-standard hover:bg-surface-hover",
            "focus-visible:bg-surface-hover",
            INTERACTIVE_CURSOR_CLASS
          )}
          {...interactiveProps}
        >
          <Card className="space-y-2 p-4">{body}</Card>
        </div>
        {modal}
      </>
    );
  }

  return (
    <>
      <div
        aria-live="polite"
        className={cn(
          SURFACE_CARD_CLASS,
          "group overflow-hidden outline-none",
          "transition-colors duration-150 ease-standard hover:bg-surface-hover",
          "focus-visible:bg-surface-hover",
          INTERACTIVE_CURSOR_CLASS
        )}
        {...interactiveProps}
      >
        <div className={SIDEBAR_CARD_BODY_CLASS}>{body}</div>
      </div>
      {modal}
    </>
  );
};

export default memo(DailyHpClaimCard);
