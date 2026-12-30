import { CheckIcon } from "@heroicons/react/24/outline";
import { Caption } from "@/components/Shared/UI/Typography";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import { useSignupStore } from "./signupStore";

/**
 * Three steps, named before the work starts: the signup used to open on a
 * username field with no statement of what it would ask for next, and the
 * wallet requirement only appeared once a wallet prompt did.
 */
interface SignupProgressProps {
  isWalletConnected?: boolean;
}

const SignupProgress = ({ isWalletConnected = false }: SignupProgressProps) => {
  const { t } = useLocale();
  const { screen } = useSignupStore();

  const steps = [
    t("auth.signup.stepWallet"),
    t("auth.signup.stepUsername"),
    t("auth.signup.stepDone")
  ];

  const activeIndex =
    screen === "success"
      ? 2
      : screen === "minting" || isWalletConnected
        ? 1
        : 0;

  return (
    <div className="space-y-2">
      <ol
        aria-label={t("shared.signupTitle")}
        className="flex items-center gap-x-2"
      >
        {steps.map((step, index) => {
          const isComplete = index < activeIndex;
          const isActive = index === activeIndex;

          return (
            <li className="flex min-w-0 flex-1 items-center gap-x-2" key={step}>
              <span
                aria-hidden
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full font-semibold text-xs leading-none",
                  isComplete && "bg-brand-600 text-white",
                  isActive && "bg-brand-600/15 text-brand-text",
                  !(isComplete || isActive) &&
                    "bg-surface-inset text-text-secondary"
                )}
              >
                {isComplete ? (
                  <CheckIcon className="size-icon-2xs" />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  "truncate text-xs",
                  isActive
                    ? "font-semibold text-text-primary"
                    : "text-text-secondary"
                )}
              >
                {step}
              </span>
              {index < steps.length - 1 ? (
                <span
                  aria-hidden
                  className="h-px min-w-2 flex-1 bg-border-default"
                />
              ) : null}
            </li>
          );
        })}
      </ol>
      <Caption>{t("auth.signup.requirements")}</Caption>
    </div>
  );
};

export default SignupProgress;
