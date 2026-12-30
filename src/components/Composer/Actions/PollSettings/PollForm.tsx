import { PlusIcon, XMarkIcon } from "@heroicons/react/24/outline";
import type { Dispatch, SetStateAction } from "react";
import ToggleWithHelper from "@/components/Shared/ToggleWithHelper";
import Button from "@/components/Shared/UI/Button";
import Input from "@/components/Shared/UI/Input";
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

interface PollFormProps {
  setShowModal: Dispatch<SetStateAction<boolean>>;
}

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

const PollForm = ({ setShowModal }: PollFormProps) => {
  const { t } = useLocale();
  const { pollAction, reset, setPollAction } = usePollActionStore();

  const setPollType = (data: Partial<PollActionType>) => {
    setPollAction({ ...pollAction, ...data });
  };

  const handleTogglePoll = () => {
    if (pollAction.enabled) {
      reset();
      return;
    }

    setPollType({ enabled: true });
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

  const handleSave = () => {
    setShowModal(false);
  };

  const handleReset = () => {
    reset();
    setShowModal(false);
  };

  const optionError = pollAction.enabled
    ? validatePollOptions(normalizePollOptions(pollAction.options))
    : null;

  return (
    <>
      <div className="p-5">
        <ToggleWithHelper
          description={t("home.composer.poll.enableDescription")}
          heading={t("home.composer.poll.enableHeading")}
          on={pollAction.enabled}
          setOn={handleTogglePoll}
        />
      </div>
      {pollAction.enabled ? (
        <>
          <div className="divider" />
          <div className="space-y-4 p-5">
            {pollAction.options.map((option, index) => {
              const optionNumber = index + 1;

              return (
                <div
                  className="flex items-end gap-2"
                  key={`poll-option-${optionNumber}`}
                >
                  <Input
                    label={formatTranslation(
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
                  {pollAction.options.length > POLL_MIN_OPTIONS ? (
                    <button
                      aria-label={t("home.composer.poll.removeOption")}
                      className={cn(
                        "mb-1 flex size-11 shrink-0 items-center justify-center rounded-control text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover",
                        FOCUS_RING_CLASS
                      )}
                      onClick={() => handleRemoveOption(index)}
                      type="button"
                    >
                      <XMarkIcon className="size-icon-lg" />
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
              >
                {t("home.composer.poll.addOption")}
              </Button>
            ) : null}
            <div>
              <div className="mb-2 font-medium text-text-primary tracking-tight">
                {t("home.composer.poll.duration")}
              </div>
              <div className="flex flex-wrap gap-2">
                {POLL_DURATION_PRESET_IDS.map((presetId) => {
                  const isSelected = pollAction.durationPresetId === presetId;

                  return (
                    <button
                      aria-pressed={isSelected}
                      className={cn(
                        "min-h-11 rounded-control border px-3 font-medium text-sm",
                        FOCUS_RING_CLASS,
                        isSelected
                          ? "border-brand-600 bg-brand-600 text-white"
                          : "border-border-default bg-transparent text-text-primary transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover"
                      )}
                      key={presetId}
                      onClick={() =>
                        setPollType({ durationPresetId: presetId })
                      }
                      type="button"
                    >
                      {t(DURATION_LABEL_KEYS[presetId])}
                    </button>
                  );
                })}
              </div>
            </div>
            <ToggleWithHelper
              description={t("home.composer.poll.allowMultipleDescription")}
              heading={t("home.composer.poll.allowMultiple")}
              on={pollAction.allowMultipleAnswers}
              setOn={(on) => setPollType({ allowMultipleAnswers: on })}
            />
            {optionError ? (
              <p className="text-danger-text text-sm" role="alert">
                {t(POLL_OPTION_ERROR_KEYS[optionError])}
              </p>
            ) : null}
          </div>
        </>
      ) : null}
      <div className="divider" />
      <div className="flex space-x-2 p-5">
        <Button className="ml-auto" onClick={handleReset} outline>
          {pollAction.enabled
            ? t("home.composer.reset")
            : t("home.composer.cancel")}
        </Button>
        <Button disabled={Boolean(optionError)} onClick={handleSave}>
          {t("home.composer.save")}
        </Button>
      </div>
    </>
  );
};

export default PollForm;
