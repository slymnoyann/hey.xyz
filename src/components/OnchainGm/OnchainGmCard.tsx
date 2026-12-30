import { CheckCircleIcon, ClockIcon } from "@heroicons/react/24/outline";
import type { MouseEvent } from "react";
import { useEffect, useId, useState } from "react";
import type { Address } from "viem";
import { useAccount } from "wagmi";
import Button from "@/components/Shared/UI/Button";
import type { OnchainGmNetwork } from "@/data/onchainGm";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useIntersectionObserver } from "@/hooks/browserHooks";
import { useLocale } from "@/hooks/useLocale";
import useOnchainGmAction from "@/hooks/useOnchainGmAction";
import useOnchainGmCooldown from "@/hooks/useOnchainGmCooldown";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";

interface OnchainGmCardProps {
  className?: string;
  network: OnchainGmNetwork;
  preview?: boolean;
}

interface OnchainGmStatusProps {
  countdownLabel: string;
  hasGm: boolean;
  isGmOnCooldown: boolean;
  statusId: string;
}

const ONCHAIN_GM_CARD_PREFETCH_MARGIN = "360px 0px";

const ONCHAIN_GM_DEPLOY_FILLED_CLASS = cn(
  "border-text-primary bg-text-primary text-white",
  "transition-colors duration-150 ease-standard hover:border-zinc-800 hover:bg-zinc-800 hover:text-white",
  "active:border-zinc-800 active:bg-zinc-800 active:text-white",
  "focus-visible:border-zinc-800 focus-visible:bg-zinc-800",
  "dark:border-white dark:bg-white dark:text-zinc-950",
  "dark:hover:border-zinc-200 dark:hover:bg-zinc-200 dark:hover:text-zinc-950",
  "dark:active:border-zinc-200 dark:active:bg-zinc-200 dark:active:text-zinc-950",
  "dark:focus-visible:border-zinc-200 dark:focus-visible:bg-zinc-200"
);

const formatCountdown = (
  secondsRaw: bigint | undefined,
  t: (key: TranslationKey) => string
): string => {
  const seconds = Number(secondsRaw ?? 0n);

  if (!Number.isFinite(seconds) || seconds <= 0) {
    return t("home.composer.onchainGm.ready");
  }

  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);

  if (hours <= 0) {
    return formatTranslation(t("home.composer.onchainGm.countdownMinutes"), {
      minutes
    });
  }

  return formatTranslation(t("home.composer.onchainGm.countdownHoursMinutes"), {
    hours,
    minutes
  });
};

const OnchainGmStatus = ({
  countdownLabel,
  hasGm,
  isGmOnCooldown,
  statusId
}: OnchainGmStatusProps) => {
  const { t } = useLocale();
  const statusLabel = hasGm
    ? countdownLabel
    : t("home.composer.onchainGm.deployOnly");
  const statusAriaLabel =
    hasGm && isGmOnCooldown
      ? formatTranslation(t("home.composer.onchainGm.nextGmIn"), {
          countdown: countdownLabel
        })
      : statusLabel;

  return (
    <output
      aria-atomic="true"
      aria-label={statusAriaLabel}
      aria-live="polite"
      className="flex items-center gap-1 text-sm text-text-secondary leading-snug"
      id={statusId}
    >
      {hasGm && isGmOnCooldown ? (
        <ClockIcon aria-hidden className="size-icon-sm shrink-0" />
      ) : null}
      {hasGm && !isGmOnCooldown ? (
        <CheckCircleIcon
          aria-hidden
          className="size-icon-sm shrink-0 text-success-text"
        />
      ) : null}
      <span className="truncate tabular-nums">{statusLabel}</span>
    </output>
  );
};

const OnchainGmCard = ({
  className,
  network,
  preview = false
}: OnchainGmCardProps) => {
  const { t } = useLocale();
  const statusId = useId();
  const { address } = useAccount();
  const [cardRef, intersectionEntry] = useIntersectionObserver({
    root: null,
    rootMargin: ONCHAIN_GM_CARD_PREFETCH_MARGIN,
    threshold: 0
  });
  const [hasEnteredViewport, setHasEnteredViewport] = useState(false);
  const { activeAction, execute, isPending } = useOnchainGmAction(network);
  const { data: timeUntilNextGm } = useOnchainGmCooldown({
    address: address as Address | undefined,
    enabled: hasEnteredViewport,
    network
  });

  useEffect(() => {
    if (intersectionEntry?.isIntersecting) {
      setHasEnteredViewport(true);
    }
  }, [intersectionEntry?.isIntersecting]);

  const countdownLabel = formatCountdown(timeUntilNextGm, t);
  const hasGm = Boolean(network.gmContract);
  const isGmOnCooldown = hasGm && Number(timeUntilNextGm ?? 0n) > 0;
  const isGmDisabled = !hasGm || isPending || isGmOnCooldown;
  const isDeployDisabled = isPending;
  const gmAriaLabel = formatTranslation(
    t("home.composer.onchainGm.sayGmOnNetworkAria"),
    { network: network.name }
  );
  const deployAriaLabel = formatTranslation(
    t("home.composer.onchainGm.deployOnNetworkAria"),
    { network: network.name }
  );

  const handleGmClick = (event: MouseEvent<HTMLButtonElement>): void => {
    stopEventPropagation(event);

    if (preview || isGmDisabled) {
      return;
    }

    hapticSelection();
    void execute("gm");
  };

  const handleDeployClick = (event: MouseEvent<HTMLButtonElement>): void => {
    stopEventPropagation(event);

    if (preview || isDeployDisabled) {
      return;
    }

    hapticSelection();
    void execute("deploy");
  };

  return (
    <div
      className={cn(
        "@container w-full overflow-hidden rounded-panel border border-border-default bg-surface-canvas",
        className
      )}
      onClick={stopEventPropagation}
      ref={cardRef}
    >
      <div className="flex @sm:flex-row flex-col @sm:items-center @sm:gap-4 gap-3 @sm:p-5 p-4">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <img
            alt={formatTranslation(
              t("home.composer.onchainGm.networkLogoAlt"),
              { network: network.name }
            )}
            className="size-11 shrink-0 rounded-control border border-border-default bg-surface-raised object-contain p-1"
            decoding="async"
            height={44}
            loading="lazy"
            src={network.logoUrl}
            width={44}
          />
          <div className="min-w-0 flex-1">
            <p
              className="truncate font-semibold text-base text-text-primary leading-snug"
              translate="no"
            >
              {network.name}
            </p>
            <OnchainGmStatus
              countdownLabel={countdownLabel}
              hasGm={hasGm}
              isGmOnCooldown={isGmOnCooldown}
              statusId={statusId}
            />
          </div>
        </div>
        <div className="flex @sm:w-auto w-full @sm:shrink-0 @sm:flex-row flex-col gap-2">
          {hasGm ? (
            <Button
              aria-describedby={isGmOnCooldown ? statusId : undefined}
              aria-disabled={isGmDisabled}
              aria-label={gmAriaLabel}
              className="@sm:w-auto w-full @sm:min-w-28 min-w-0"
              disabled={isGmDisabled}
              loading={isPending && activeAction === "gm"}
              onClick={handleGmClick}
            >
              <span className="truncate">
                {t("home.composer.onchainGm.sayGm")}
              </span>
            </Button>
          ) : null}
          <Button
            aria-disabled={isDeployDisabled}
            aria-label={deployAriaLabel}
            className={cn(
              "w-full min-w-0",
              hasGm && ONCHAIN_GM_DEPLOY_FILLED_CLASS,
              hasGm ? "@sm:w-auto @sm:min-w-28" : "w-full"
            )}
            disabled={isDeployDisabled}
            loading={isPending && activeAction === "deploy"}
            onClick={handleDeployClick}
          >
            <span className="truncate">
              {t("home.composer.onchainGm.deploy")}
            </span>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default OnchainGmCard;
