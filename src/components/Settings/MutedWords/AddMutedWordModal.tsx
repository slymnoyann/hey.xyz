import { useCallback, useState } from "react";
import Button from "@/components/Shared/UI/Button";
import Checkbox from "@/components/Shared/UI/Checkbox";
import { FieldError } from "@/components/Shared/UI/FieldError";
import Input from "@/components/Shared/UI/Input";
import Modal from "@/components/Shared/UI/Modal";
import { hapticSelection } from "@/helpers/haptics";
import { mutedWordExpiresAtFromDuration } from "@/helpers/mutedWords/mutedWordExpiry";
import { sanitizeMutedWordValue } from "@/helpers/mutedWords/sanitizeMutedWordValue";
import {
  MUTED_WORDS_MAX_COUNT,
  MUTED_WORDS_MAX_VALUE_LENGTH,
  type MutedWordDuration,
  type MutedWordTarget
} from "@/helpers/mutedWords/types";
import { useLocale } from "@/hooks/useLocale";
import useMutedWords from "@/hooks/useMutedWords";

interface AddMutedWordModalProps {
  onClose: () => void;
  show: boolean;
  wordCount: number;
}

const durationOptions: MutedWordDuration[] = [
  "forever",
  "24_hours",
  "7_days",
  "30_days"
];

const AddMutedWordModal = ({
  onClose,
  show,
  wordCount
}: AddMutedWordModalProps) => {
  const { t } = useLocale();
  const { addMutedWord, isAdding } = useMutedWords();
  const [value, setValue] = useState("");
  const [duration, setDuration] = useState<MutedWordDuration>("forever");
  const [target, setTarget] = useState<"content" | "tag">("content");
  const [excludeFollowing, setExcludeFollowing] = useState(false);
  const [errorKey, setErrorKey] = useState<
    null | "invalidValue" | "limitReached" | "failedToSave"
  >(null);

  const handleClose = useCallback(() => {
    setValue("");
    setDuration("forever");
    setTarget("content");
    setExcludeFollowing(false);
    setErrorKey(null);
    onClose();
  }, [onClose]);

  const handleSubmit = useCallback(async () => {
    const sanitized = sanitizeMutedWordValue(value);

    if (wordCount >= MUTED_WORDS_MAX_COUNT) {
      setErrorKey("limitReached");
      return;
    }

    if (!sanitized || sanitized.length > MUTED_WORDS_MAX_VALUE_LENGTH) {
      setErrorKey("invalidValue");
      return;
    }

    setErrorKey(null);
    hapticSelection();

    const targets: MutedWordTarget[] =
      target === "content" ? ["content", "tag"] : ["tag"];

    try {
      await addMutedWord({
        actorTarget: excludeFollowing ? "exclude-following" : "all",
        expiresAt: mutedWordExpiresAtFromDuration(duration),
        targets,
        value: sanitized
      });
      handleClose();
    } catch {
      setErrorKey("failedToSave");
    }
  }, [
    addMutedWord,
    duration,
    excludeFollowing,
    handleClose,
    target,
    value,
    wordCount
  ]);

  const errorMessage =
    errorKey === "invalidValue"
      ? t("settings.mutedWords.invalidValue")
      : errorKey === "limitReached"
        ? t("settings.mutedWords.limitReached")
        : errorKey === "failedToSave"
          ? t("settings.mutedWords.failedToSave")
          : null;

  const durationLabel = (option: MutedWordDuration): string => {
    if (option === "forever") {
      return t("settings.mutedWords.durationForever");
    }

    if (option === "24_hours") {
      return t("settings.mutedWords.duration24Hours");
    }

    if (option === "7_days") {
      return t("settings.mutedWords.duration7Days");
    }

    return t("settings.mutedWords.duration30Days");
  };

  return (
    <Modal
      onClose={handleClose}
      show={show}
      title={t("settings.mutedWords.addTitle")}
    >
      <div className="space-y-5 p-5">
        <p className="text-sm text-text-secondary leading-relaxed">
          {t("settings.mutedWords.addDescription")}
        </p>
        <Input
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          label={t("settings.mutedWords.placeholder")}
          maxLength={MUTED_WORDS_MAX_VALUE_LENGTH}
          onChange={(event) => setValue(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              if (event.nativeEvent.isComposing || event.keyCode === 229) {
                return;
              }

              event.preventDefault();
              void handleSubmit();
            }
          }}
          placeholder={t("settings.mutedWords.placeholder")}
          spellCheck={false}
          value={value}
        />
        <fieldset className="space-y-2">
          <legend className="font-medium text-sm text-text-primary">
            {t("settings.mutedWords.duration")}
          </legend>
          <div className="space-y-1">
            {durationOptions.map((option) => (
              <label
                className="flex min-h-11 cursor-pointer items-center gap-3"
                htmlFor={`muted-word-duration-${option}`}
                key={option}
              >
                <input
                  checked={duration === option}
                  className="size-4 accent-brand-500"
                  id={`muted-word-duration-${option}`}
                  name="muted-word-duration"
                  onChange={() => setDuration(option)}
                  type="radio"
                  value={option}
                />
                <span>{durationLabel(option)}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="space-y-2">
          <legend className="font-medium text-sm text-text-primary">
            {t("settings.mutedWords.target")}
          </legend>
          <label
            className="flex min-h-11 cursor-pointer items-center gap-3"
            htmlFor="muted-word-target-content"
          >
            <input
              checked={target === "content"}
              className="size-4 accent-brand-500"
              id="muted-word-target-content"
              name="muted-word-target"
              onChange={() => setTarget("content")}
              type="radio"
              value="content"
            />
            <span>{t("settings.mutedWords.targetContent")}</span>
          </label>
          <label
            className="flex min-h-11 cursor-pointer items-center gap-3"
            htmlFor="muted-word-target-tag"
          >
            <input
              checked={target === "tag"}
              className="size-4 accent-brand-500"
              id="muted-word-target-tag"
              name="muted-word-target"
              onChange={() => setTarget("tag")}
              type="radio"
              value="tag"
            />
            <span>{t("settings.mutedWords.targetTag")}</span>
          </label>
        </fieldset>
        <Checkbox
          checked={excludeFollowing}
          label={t("settings.mutedWords.excludeFollowing")}
          onChange={(event) => setExcludeFollowing(event.currentTarget.checked)}
        />
        {errorMessage ? <FieldError message={errorMessage} /> : null}
        <Button
          className="w-full"
          disabled={isAdding}
          loading={isAdding}
          onClick={() => {
            void handleSubmit();
          }}
        >
          {t("settings.mutedWords.add")}
        </Button>
      </div>
    </Modal>
  );
};

export default AddMutedWordModal;
