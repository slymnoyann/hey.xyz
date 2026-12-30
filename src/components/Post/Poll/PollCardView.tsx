import { CheckIcon } from "@heroicons/react/24/solid";
import { useMemo } from "react";
import {
  POLL_CARD_FRAME_CLASS,
  POLL_OPTION_EDGE_CLASS,
  POLL_OPTION_HOVER_CLASS,
  POLL_OPTION_SELECTED_CLASS
} from "@/components/Post/Poll/pollCardShared";
import Button from "@/components/Shared/UI/Button";
import cn from "@/helpers/cn";
import {
  FOCUS_RING_CLASS,
  TOUCH_TARGET_EXPAND_CLASS
} from "@/helpers/interactionStyles";
import { formatPollRelativeTime } from "@/helpers/pollFormatTime";
import type { PollView } from "@/helpers/pollOnChainReads";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";

interface PollCardViewProps {
  className?: string;
  isVoting?: boolean;
  onOpenVoters?: () => void;
  onToggleOption: (index: number) => void;
  onVote: () => void;
  poll: PollView;
  selectedIndices: number[];
  showResults: boolean;
}

const PollCardView = ({
  className = "",
  isVoting = false,
  onOpenVoters,
  onToggleOption,
  onVote,
  poll,
  selectedIndices,
  showResults
}: PollCardViewProps) => {
  const { locale, t } = useLocale();
  const selectedSet = useMemo(
    () => new Set(selectedIndices),
    [selectedIndices]
  );
  const relativeTime = formatPollRelativeTime(poll.endTimestamp, locale);
  const timeLabel = poll.isActive
    ? formatTranslation(t("post.poll.endsIn"), { time: relativeTime })
    : formatTranslation(t("post.poll.endedOn"), { time: relativeTime });
  const canSelect = poll.isActive && !poll.hasVoted && !isVoting;

  return (
    <section
      aria-label={t("post.poll.title")}
      className={cn(POLL_CARD_FRAME_CLASS, className)}
      onClick={stopEventPropagation}
    >
      <ul className="space-y-2">
        {poll.options.map((option, index) => {
          const isSelected = selectedSet.has(index) || option.myVote;
          const barWidth = showResults ? option.votePercentage : 0;

          return (
            <li key={`${option.option}-${index}`}>
              <button
                aria-pressed={isSelected}
                className={cn(
                  "relative flex min-h-11 w-full overflow-hidden rounded-well border px-3 py-2 text-left",
                  FOCUS_RING_CLASS,
                  POLL_OPTION_EDGE_CLASS,
                  isSelected ? POLL_OPTION_SELECTED_CLASS : null,
                  canSelect && !isSelected ? POLL_OPTION_HOVER_CLASS : null,
                  !canSelect && "cursor-default"
                )}
                disabled={!canSelect}
                onClick={() => onToggleOption(index)}
                type="button"
              >
                {showResults ? (
                  <span
                    aria-hidden
                    className="absolute inset-y-0 left-0 bg-brand-300 dark:bg-brand-500/25"
                    style={{ width: `${barWidth}%` }}
                  />
                ) : null}
                <span className="relative flex min-w-0 flex-1 items-center justify-between gap-3">
                  <span className="flex min-w-0 items-center gap-2">
                    {isSelected ? (
                      <CheckIcon className="size-icon-sm shrink-0 text-brand-600" />
                    ) : null}
                    <span className="truncate font-medium text-sm text-text-primary">
                      {option.option}
                    </span>
                  </span>
                  {showResults ? (
                    <span className="shrink-0 text-sm text-text-secondary tabular-nums">
                      {option.votePercentage}%
                    </span>
                  ) : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      {poll.allowMultipleAnswers && canSelect ? (
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-sm text-text-secondary">
            {t("post.poll.multipleHint")}
          </p>
          <Button
            disabled={selectedIndices.length === 0 || isVoting}
            loading={isVoting}
            onClick={onVote}
            size="sm"
          >
            {isVoting ? t("post.poll.voting") : t("post.poll.vote")}
          </Button>
        </div>
      ) : null}
      <button
        aria-label={t("post.poll.votersAria")}
        className={cn(
          "-mx-1 mt-3 flex w-full items-center justify-between gap-3 rounded-control px-1 py-1 text-left text-sm text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover",
          TOUCH_TARGET_EXPAND_CLASS,
          FOCUS_RING_CLASS
        )}
        onClick={(event) => {
          stopEventPropagation(event);
          onOpenVoters?.();
        }}
        type="button"
      >
        <span>
          {formatTranslation(t("post.poll.totalVotes"), {
            count: poll.totalVotes
          })}
        </span>
        <span>{timeLabel}</span>
      </button>
    </section>
  );
};

export default PollCardView;
