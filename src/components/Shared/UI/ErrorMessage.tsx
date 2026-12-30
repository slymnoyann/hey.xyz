import { memo } from "react";
import cn from "@/helpers/cn";
import {
  getErrorMessageText,
  isTechnicalFetchError
} from "@/helpers/isTechnicalFetchError";
import { SURFACE_WELL_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { translateErrorMessage } from "@/i18n/translateErrorMessage";
import Button from "./Button";
import { H6 } from "./Typography";

interface ErrorMessageProps {
  className?: string;
  error?: { message?: string; networkError?: { message?: string } | null };
  /** Shows a "Try again" button; pass the query's refetch. */
  onRetry?: () => unknown;
  title?: string;
}

const ErrorMessage = ({
  className = "",
  error,
  onRetry,
  title
}: ErrorMessageProps) => {
  const { t } = useLocale();

  if (!error) {
    return null;
  }

  const rawMessage = getErrorMessageText(error);
  // "Unauthenticated - Authentication is required to access 'x'" is for us.
  const isSignedOut = /unauthenticated|authentication is required/i.test(
    rawMessage ?? ""
  );
  const translatedMessage = rawMessage ? translateErrorMessage(rawMessage) : "";
  const description = isSignedOut
    ? t("common.session.ended")
    : !rawMessage ||
        isTechnicalFetchError(rawMessage) ||
        isTechnicalFetchError(translatedMessage) ||
        // "Something went wrong" alone leaves nothing to do.
        translatedMessage === t("common.errors.somethingWentWrong")
      ? t("common.errors.checkConnection")
      : translatedMessage;
  const showDescription = Boolean(description) && description !== title;

  return (
    <div
      className={cn(
        cn(
          "space-y-1",
          SURFACE_WELL_CLASS,
          "px-4 py-3 ring-1 ring-border-default"
        ),
        className
      )}
      role="alert"
    >
      {title ? <H6 className="text-text-primary">{title}</H6> : null}
      {showDescription ? (
        <p className="text-sm text-text-secondary leading-relaxed">
          {description}
        </p>
      ) : null}
      {onRetry ? (
        <Button
          className="mt-2"
          onClick={() => {
            void onRetry();
          }}
          outline
          size="sm"
          type="button"
        >
          {t("common.retry")}
        </Button>
      ) : null}
    </div>
  );
};

export default memo(ErrorMessage);
