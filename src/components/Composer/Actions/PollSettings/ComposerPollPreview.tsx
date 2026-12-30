import { PlusIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { memo } from "react";
import { POLL_CARD_FRAME_CLASS } from "@/components/Post/Poll/pollCardShared";
import { PollIcon } from "@/components/Shared/Icons/PollIcon";
import Button from "@/components/Shared/UI/Button";
import Input from "@/components/Shared/UI/Input";
import Toggle from "@/components/Shared/UI/Toggle";
import { COMPOSER_PREVIEW_INSET_CLASS } from "@/data/constants";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import {
  normalizePollOptions,
  POLL_DURATION_PRESET_IDS,
  POLL_MAX_OPTIONS,
  POLL_MIN_OPTIONS,
  POLL_OPTION_MAX_LENGTH,
  type PollDurationPresetId,
  type PollOptionValidationError,
  validatePollOptions
} from "@/helpers/pollConstraints";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { usePollActionStore } from "@/store/non-persisted/post/usePollActionStore";
import type { PollActionType } from "@/types/hey";

const POLL_OPTION_ERROR_KEYS: Record<
  PollOptionValidationError,
  | "home.composer.validation.pollDuplicateOptions"
  | "home.composer.validation.pollOptionCount"
  | "home.composer.validation.pollOptionLength"
> = {
  pollDuplicateOptions: "home.composer.validation.pollDuplicateOptions",
  pollOptionCount: "home.composer.validation.pollOptionCount",
  pollOptionLength: "home.composer.validation.pollOptionLength"
};

const DURATION_LABEL_KEYS: Record<
  PollDurationPresetId,
  | "home.composer.poll.duration1d"
  | "home.composer.poll.duration1h"
  | "home.composer.poll.duration3d"
  | "home.composer.poll.duration6h"
  | "home.composer.poll.duration7d"
> = {
  "1d": "home.composer.poll.duration1d",
  "1h": "home.composer.poll.duration1h",
  "3d": "home.composer.poll.duration3d",
  "6h": "home.composer.poll.duration6h",
  "7d": "home.composer.poll.duration7d"
};

/**
 * Inline poll builder mounted right below the editor draft so the user writes
 * the poll question and options in one unbroken context instead of a nested modal.
 */
const ComposerPollPreview = () => {
  const { t } = useLocale();
  const { pollAction, reset, setPollAction } = usePollActionStore();

  if (!pollAction.enabled) {
    return null;
  }

  const setPollType = (data: Partial<PollActionType>) => {
    setPollAction({ ...pollAction, ...data });
  };

  const handleOptionChange = (index: number, value: string) => {
    const options = [...pollAction.options];
    options[index] = value;
    setPollType({ options });
  };

  const handleAddOption = () => {
    if (pollAction.options.length >= POLL_MAX_OPTIONS) {
      return;
    }

    setPollType({ options: [...pollAction.options, ""] });
  };

  const handleRemoveOption = (index: number) => {
    if (pollAction.options.length <= POLL_MIN_OPTIONS) {
      return;
    }

    setPollType({
      options: pollAction.options.filter(
        (_, optionIndex) => optionIndex !== index
      )
    });
  };

  const nonEmptyOptions = normalizePollOptions(pollAction.options);
  const optionError =
    nonEmptyOptions.length > 0 ? validatePollOptions(nonEmptyOptions) : null;

  return (
    <section
      aria-label={t("home.composer.poll.previewAria")}
      className={cn(
        COMPOSER_PREVIEW_INSET_CLASS,
        POLL_CARD_FRAME_CLASS,
        "mt-3 space-y-3"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold text-sm text-text-primary">
          <PollIcon aria-hidden className="size-icon-sm text-brand-text" />
          <span>{t("home.composer.poll.settings")}</span>
        </div>
        <button
          aria-label={t("home.composer.reset")}
          className={cn(
            "inline-flex size-8 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary",
            FOCUS_RING_CLASS
          )}
          onClick={reset}
          type="button"
        >
          <XMarkIcon aria-hidden className="size-icon-sm" />
        </button>
      </div>

      <div className="space-y-2">
        {pollAction.options.map((option, index) => {
          const optionNumber = index + 1;

          return (
            <div
              className="flex items-center gap-2"
              key={`inline-poll-option-${optionNumber}`}
            >
              <div className="min-w-0 flex-1">
                <Input
                  aria-label={formatTranslation(
                    t("home.composer.poll.optionLabel"),
                    { index: optionNumber }
                  )}
                  maxLength={POLL_OPTION_MAX_LENGTH}
                  onChange={(event) =>
                    handleOptionChange(index, event.target.value)
                  }
                  placeholder={formatTranslation(
                    t("home.composer.poll.optionPlaceholder"),
                    { index: optionNumber }
                  )}
                  value={option}
                />
              </div>
              {pollAction.options.length > POLL_MIN_OPTIONS ? (
                <button
                  aria-label={t("home.composer.poll.removeOption")}
                  className={cn(
                    "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary",
                    FOCUS_RING_CLASS
                  )}
                  onClick={() => handleRemoveOption(index)}
                  type="button"
                >
                  <XMarkIcon aria-hidden className="size-icon-sm" />
                </button>
              ) : null}
            </div>
          );
        })}

        {pollAction.options.length < POLL_MAX_OPTIONS ? (
          <Button
            icon={<PlusIcon className="size-icon-sm" />}
            onClick={handleAddOption}
            outline
            size="sm"
            type="button"
          >
            {t("home.composer.poll.addOption")}
          </Button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-border-default border-t pt-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {POLL_DURATION_PRESET_IDS.map((presetId) => {
            const isSelected = pollAction.durationPresetId === presetId;

            return (
              <button
                aria-pressed={isSelected}
                className={cn(
                  "min-h-8 rounded-full border px-2.5 font-medium text-xs transition-colors duration-150 ease-standard",
                  FOCUS_RING_CLASS,
                  isSelected
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-border-default bg-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                )}
                key={presetId}
                onClick={() => setPollType({ durationPresetId: presetId })}
                type="button"
              >
                {t(DURATION_LABEL_KEYS[presetId])}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 text-text-secondary text-xs">
          <span>{t("home.composer.poll.allowMultiple")}</span>
          <Toggle
            ariaLabel={t("home.composer.poll.allowMultiple")}
            on={pollAction.allowMultipleAnswers}
            setOn={(on) => setPollType({ allowMultipleAnswers: on })}
          />
        </div>
      </div>

      {optionError ? (
        <p className="text-danger-text text-xs" role="alert">
          {t(POLL_OPTION_ERROR_KEYS[optionError])}
        </p>
      ) : null}
    </section>
  );
};

export default memo(ComposerPollPreview);
