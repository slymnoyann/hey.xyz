import {
  DocumentTextIcon,
  HashtagIcon,
  SpeakerXMarkIcon,
  TrashIcon
} from "@heroicons/react/24/outline";
import { useCallback, useMemo, useState } from "react";
import Skeleton from "@/components/Shared/Skeleton";
import Alert from "@/components/Shared/UI/Alert";
import Button from "@/components/Shared/UI/Button";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import { hapticSelection } from "@/helpers/haptics";
import {
  isMutedWordExpired,
  mutedWordExpiresAtFromDuration
} from "@/helpers/mutedWords/mutedWordExpiry";
import type { MutedWord, MutedWordDuration } from "@/helpers/mutedWords/types";
import { useLocale } from "@/hooks/useLocale";
import useMutedWords from "@/hooks/useMutedWords";
import type { Locale } from "@/i18n/types";
import AddMutedWordModal from "./AddMutedWordModal";

const durationOptions: MutedWordDuration[] = [
  "24_hours",
  "7_days",
  "30_days",
  "forever"
];

const formatRelativeExpiry = (expiresAt: string, locale: Locale): string => {
  const expiry = Date.parse(expiresAt);
  const diffMs = expiry - Date.now();
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const absSeconds = Math.abs(diffMs) / 1000;

  if (absSeconds < 3600) {
    return formatter.format(Math.round(diffMs / 60_000), "minute");
  }

  if (absSeconds < 86_400) {
    return formatter.format(Math.round(diffMs / 3_600_000), "hour");
  }

  return formatter.format(Math.round(diffMs / 86_400_000), "day");
};

const MutedWordRow = ({
  onRemove,
  onRenew,
  word
}: {
  onRemove: (word: MutedWord) => void;
  onRenew: (word: MutedWord) => void;
  word: MutedWord;
}) => {
  const { locale, t } = useLocale();
  const includesContent = word.targets.includes("content");
  const expired = isMutedWordExpired(word.expiresAt);
  const Icon = includesContent ? DocumentTextIcon : HashtagIcon;

  const metaParts: string[] = [];

  if (word.expiresAt) {
    if (expired) {
      metaParts.push(t("settings.mutedWords.expired"));
    } else {
      metaParts.push(
        t("settings.mutedWords.expiresIn").replace(
          "{time}",
          formatRelativeExpiry(word.expiresAt, locale)
        )
      );
    }
  }

  if (word.actorTarget === "exclude-following") {
    metaParts.push(t("settings.mutedWords.excludeFollowingHint"));
  }

  return (
    <div className="flex min-h-11 items-start justify-between gap-3 px-4 py-3 sm:px-5">
      <div className="flex min-w-0 items-start gap-3">
        <Icon className="mt-0.5 size-5 shrink-0 text-text-secondary" />
        <div className="min-w-0 space-y-0.5">
          <div className="font-medium text-text-primary">
            {word.value}{" "}
            <span className="font-normal text-sm text-text-secondary">
              {includesContent
                ? t("settings.mutedWords.inTextAndTags")
                : t("settings.mutedWords.inTags")}
            </span>
          </div>
          {metaParts.length > 0 ? (
            <div className="text-sm text-text-secondary">
              {metaParts.join(" · ")}
              {expired ? (
                <>
                  {" · "}
                  <button
                    className="font-medium text-text-primary"
                    onClick={() => {
                      hapticSelection();
                      onRenew(word);
                    }}
                    type="button"
                  >
                    {t("settings.mutedWords.renew")}
                  </button>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <button
        aria-label={t("settings.mutedWords.remove")}
        className="mt-0.5 rounded-full p-2 text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-danger-600 focus-visible:bg-surface-hover"
        onClick={() => {
          hapticSelection();
          onRemove(word);
        }}
        type="button"
      >
        <TrashIcon className="size-icon-lg" />
      </button>
    </div>
  );
};

const List = () => {
  const { t } = useLocale();
  const {
    error,
    isLoading,
    isRemoving,
    isUpdating,
    removeMutedWord,
    updateMutedWordExpiry,
    words
  } = useMutedWords();
  const [showAddModal, setShowAddModal] = useState(false);
  const [wordToRemove, setWordToRemove] = useState<MutedWord | null>(null);
  const [wordToRenew, setWordToRenew] = useState<MutedWord | null>(null);
  const [renewDuration, setRenewDuration] =
    useState<MutedWordDuration>("7_days");

  const sortedWords = useMemo(
    () =>
      words.toSorted(
        (left, right) =>
          Date.parse(right.createdAt) - Date.parse(left.createdAt)
      ),
    [words]
  );

  const handleRemove = useCallback(async () => {
    if (!wordToRemove) {
      return;
    }

    try {
      await removeMutedWord(wordToRemove.id);
      setWordToRemove(null);
    } catch {
      //
    }
  }, [removeMutedWord, wordToRemove]);

  const handleRenew = useCallback(async () => {
    if (!wordToRenew) {
      return;
    }

    try {
      await updateMutedWordExpiry(
        wordToRenew.id,
        mutedWordExpiresAtFromDuration(renewDuration)
      );
      setWordToRenew(null);
    } catch {
      //
    }
  }, [renewDuration, updateMutedWordExpiry, wordToRenew]);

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

  if (isLoading) {
    return (
      <div aria-busy="true">
        <div className="flex justify-end px-4 py-3 sm:px-5">
          <Skeleton className="h-8 w-20 rounded-full" />
        </div>
        <div className="divide-y divide-border-default">
          {Array.from({ length: 3 }, (_, index) => (
            <div
              className="flex min-h-11 items-start justify-between gap-3 px-4 py-3 sm:px-5"
              key={`muted-word-skeleton-${index}`}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <Skeleton className="mt-0.5 size-5 shrink-0 rounded" />
                <div className="min-w-0 flex-1 space-y-1.5">
                  <Skeleton className="h-4 w-44 max-w-[75%] rounded" />
                  <Skeleton className="h-3.5 w-32 max-w-[55%] rounded" />
                </div>
              </div>
              <Skeleton className="size-9 shrink-0 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <ErrorMessage
        className="m-5"
        error={error}
        title={t("settings.mutedWords.failedToLoad")}
      />
    );
  }

  return (
    <>
      <div className="flex justify-end px-4 py-3 sm:px-5">
        <Button
          onClick={() => {
            hapticSelection();
            setShowAddModal(true);
          }}
          outline
          size="sm"
        >
          {t("settings.mutedWords.add")}
        </Button>
      </div>
      {sortedWords.length === 0 ? (
        <EmptyState
          hideCard
          icon={<SpeakerXMarkIcon className="size-icon-3xl" />}
          message={t("settings.mutedWords.empty")}
        />
      ) : (
        <div className="divide-y divide-border-default">
          {sortedWords.map((word) => (
            <MutedWordRow
              key={word.id}
              onRemove={setWordToRemove}
              onRenew={(next) => {
                setRenewDuration("7_days");
                setWordToRenew(next);
              }}
              word={word}
            />
          ))}
        </div>
      )}
      <AddMutedWordModal
        onClose={() => setShowAddModal(false)}
        show={showAddModal}
        wordCount={words.length}
      />
      <Alert
        confirmText={t("settings.mutedWords.remove")}
        description={t("settings.mutedWords.removeConfirm").replace(
          "{word}",
          wordToRemove?.value ?? ""
        )}
        destructive
        isPerformingAction={isRemoving}
        onClose={() => setWordToRemove(null)}
        onConfirm={() => {
          void handleRemove();
        }}
        show={Boolean(wordToRemove)}
        title={t("settings.mutedWords.removeTitle")}
      />
      <Alert
        confirmText={t("settings.mutedWords.renew")}
        description={t("settings.mutedWords.renewDescription")}
        isPerformingAction={isUpdating}
        onClose={() => setWordToRenew(null)}
        onConfirm={() => {
          void handleRenew();
        }}
        show={Boolean(wordToRenew)}
        title={t("settings.mutedWords.renew")}
      >
        <div className="space-y-1">
          {durationOptions.map((option) => (
            <label
              className="flex min-h-11 cursor-pointer items-center gap-3"
              htmlFor={`renew-duration-${option}`}
              key={option}
            >
              <input
                checked={renewDuration === option}
                className="size-4 accent-brand-500"
                id={`renew-duration-${option}`}
                name="renew-duration"
                onChange={() => setRenewDuration(option)}
                type="radio"
                value={option}
              />
              <span>{durationLabel(option)}</span>
            </label>
          ))}
        </div>
      </Alert>
    </>
  );
};

export default List;
