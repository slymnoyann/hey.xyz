import { memo } from "react";
import { resolveCountdownDisplay } from "@/helpers/dailyHpCard";
import useCountdown from "@/hooks/useCountdown";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

export type NextClaimCountdownVariant = "clock" | "compact";

interface NextClaimCountdownProps {
  className?: string;
  receivedAtMs: number | null;
  resetInSeconds: number | null;
  /**
   * `compact` names the largest unit only ("5 h 42 m", then "42:10" under the
   * hour). `clock` always reads as a full stopwatch, which is what the modal
   * shows where the exact second is the point.
   */
  variant?: NextClaimCountdownVariant;
}

/**
 * Owns its own tick so a one-second countdown re-renders this text only. Call
 * sites that sit inside a live region must mark it `aria-hidden` and expose a
 * static reset time instead.
 */
const NextClaimCountdown = ({
  className,
  receivedAtMs,
  resetInSeconds,
  variant = "compact"
}: NextClaimCountdownProps) => {
  const { t } = useLocale();
  const countdown = useCountdown(
    receivedAtMs !== null && resetInSeconds !== null
      ? { receivedAtMs, resetSeconds: resetInSeconds }
      : null
  );
  const { hours, minutes, unit } = resolveCountdownDisplay(countdown);

  if (unit === "ready") {
    return (
      <span className={className}>
        {t("sidebar.dailyHpClaim.card.claimReady")}
      </span>
    );
  }

  if (variant === "clock") {
    return (
      <span className={className}>
        {formatTranslation(t("sidebar.dailyHpClaim.card.nextClaimInClock"), {
          hours: countdown.hours,
          minutes: countdown.minutes,
          seconds: countdown.seconds
        })}
      </span>
    );
  }

  if (unit === "seconds") {
    return (
      <span className={className}>
        {formatTranslation(t("sidebar.dailyHpClaim.card.nextClaimInSeconds"), {
          minutes: countdown.minutes,
          seconds: countdown.seconds
        })}
      </span>
    );
  }

  return (
    <span className={className}>
      {formatTranslation(t("sidebar.dailyHpClaim.card.nextClaimIn"), {
        hours,
        minutes
      })}
    </span>
  );
};

export default memo(NextClaimCountdown);
