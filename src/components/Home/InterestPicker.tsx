import { useState } from "react";
import Button from "@/components/Shared/UI/Button";
import cn from "@/helpers/cn";
import {
  interestOptions,
  readInterests,
  saveInterests
} from "@/helpers/communityInterests";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";

const MAX_INTERESTS = 3;

/** First-steps interest picker: up to three topics, then hands back. */
const InterestPicker = ({
  address,
  onFinish
}: {
  address: string;
  onFinish: () => void;
}) => {
  const { t, locale } = useLocale();
  const [saved] = useState(() => readInterests(address));
  const [selected, setSelected] = useState<string[]>(saved ?? []);

  const finish = (values: string[]) => {
    saveInterests(address, values);
    onFinish();
  };

  return (
    <fieldset>
      <legend className="flex w-full items-center justify-between gap-2 font-semibold text-sm text-text-primary">
        <span>{t("experience.interests")}</span>
        <span className="font-medium text-text-secondary tabular-nums">
          {selected.length}/{MAX_INTERESTS}
        </span>
      </legend>
      <div className="mt-3 flex max-h-64 flex-wrap gap-2 overflow-y-auto">
        {interestOptions.map((key) => {
          const active = selected.includes(key);

          return (
            <button
              aria-pressed={active}
              className={cn(
                "min-h-11 rounded-full border px-4 font-medium text-sm transition-colors duration-150 ease-standard disabled:opacity-50",
                active
                  ? "border-brand-500 bg-brand-500/10 text-brand-text"
                  : "border-border-default text-text-primary hover:bg-surface-hover",
                FOCUS_RING_CLASS
              )}
              disabled={!active && selected.length >= MAX_INTERESTS}
              key={key}
              onClick={() =>
                setSelected(
                  active
                    ? selected.filter((value) => value !== key)
                    : [...selected, key]
                )
              }
              type="button"
            >
              {resolveSuggestedGroupCopy(key, locale)?.name}
            </button>
          );
        })}
      </div>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <Button onClick={() => finish(saved ?? [])} outline variant="secondary">
          {t("experience.skip")}
        </Button>
        <Button
          disabled={selected.length === 0}
          onClick={() => finish(selected)}
        >
          {t("home.firstSteps.done")}
        </Button>
      </div>
    </fieldset>
  );
};

export default InterestPicker;
