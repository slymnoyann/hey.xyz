import type { ReactNode } from "react";
import Button from "@/components/Shared/UI/Button";
import { useLocale } from "@/hooks/useLocale";

/** Skip on the left, the step's forward action on the right. */
const StepFooter = ({
  continueDisabled = false,
  continueLabel,
  loading = false,
  meta,
  onContinue,
  onSkip
}: {
  continueDisabled?: boolean;
  continueLabel?: string;
  loading?: boolean;
  meta?: ReactNode;
  onContinue: () => void;
  onSkip?: () => void;
}) => {
  const { t } = useLocale();

  return (
    <div className="sticky bottom-0 border-border-subtle border-t bg-surface-float-modal px-5 py-4 sm:px-6">
      {meta ? (
        <p className="mb-3 text-center text-sm text-text-secondary tabular-nums">
          {meta}
        </p>
      ) : null}
      <div className={onSkip ? "grid grid-cols-2 gap-2" : "grid"}>
        {onSkip ? (
          <Button
            disabled={loading}
            onClick={onSkip}
            outline
            variant="secondary"
          >
            {t("experience.skip")}
          </Button>
        ) : null}
        <Button
          disabled={continueDisabled}
          loading={loading}
          onClick={onContinue}
        >
          {continueLabel ?? t("home.firstSteps.continue")}
        </Button>
      </div>
    </div>
  );
};

export default StepFooter;
