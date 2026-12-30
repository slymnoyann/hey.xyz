import { MagnifyingGlassIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { memo, useCallback, useEffect, useId, useRef } from "react";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import {
  FIELD_FOCUS_WITHIN_RING_CLASS,
  FORM_CONTROL_FONT_CLASS
} from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";

interface AccountFeedSearchProps {
  value: string;
  isExpanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  onChange: (value: string) => void;
}

const AccountFeedSearch = ({
  value,
  isExpanded,
  onExpandedChange,
  onChange
}: AccountFeedSearchProps) => {
  const { t } = useLocale();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const hasQuery = value.length > 0;

  useEffect(() => {
    if (!isExpanded) {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [isExpanded]);

  const handleClose = useCallback(() => {
    hapticSelection();
    onChange("");
    onExpandedChange(false);
  }, [onChange, onExpandedChange]);

  useEffect(() => {
    if (!isExpanded) {
      return;
    }

    const handleDocumentKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) {
        return;
      }

      if (
        document.querySelector(
          '[role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'
        )
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      handleClose();
    };

    document.addEventListener("keydown", handleDocumentKeyDown);
    return () => {
      document.removeEventListener("keydown", handleDocumentKeyDown);
    };
  }, [handleClose, isExpanded]);

  const handleExpand = () => {
    hapticSelection();
    onExpandedChange(true);
  };

  if (!isExpanded) {
    return (
      <button
        aria-controls={inputId}
        aria-expanded={false}
        aria-label={t("account.feed.searchAria")}
        className={cn(
          "relative flex size-8 shrink-0 items-center justify-center rounded-full before:absolute before:-inset-1.5 before:content-['']",
          "text-text-secondary transition-[color,background-color,transform] duration-200",
          "hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover",
          "outline-none focus-visible:bg-surface-raised",
          "active:scale-95"
        )}
        onClick={handleExpand}
        type="button"
      >
        <MagnifyingGlassIcon aria-hidden className="size-icon-sm" />
        {hasQuery ? (
          <span
            aria-hidden
            className="absolute top-1 right-1 size-1.5 rounded-full bg-brand-500"
          />
        ) : null}
      </button>
    );
  }

  return (
    <div
      className={cn(
        "motion-fade-in flex min-h-11 w-full min-w-0 items-center gap-1.5 rounded-full",
        "bg-surface-inset px-2 shadow-none ring-1 ring-border-default",
        FIELD_FOCUS_WITHIN_RING_CLASS
      )}
    >
      <MagnifyingGlassIcon
        aria-hidden
        className="ml-1 size-icon-sm shrink-0 text-brand-500"
      />
      <input
        aria-label={t("account.feed.searchAria")}
        className={cn(
          "min-w-0 flex-1 border-0 bg-transparent py-1.5 caret-brand-500 shadow-none outline-hidden",
          FORM_CONTROL_FONT_CLASS,
          "ring-0 focus:border-0 focus:shadow-none focus:outline-hidden focus:ring-0",
          "focus-visible:border-0 focus-visible:shadow-none focus-visible:outline-none focus-visible:ring-0",
          "placeholder:text-text-secondary",
          "[&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none"
        )}
        enterKeyHint="search"
        id={inputId}
        inputMode="search"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            event.stopPropagation();
            handleClose();
          }
        }}
        placeholder={t("account.feed.searchPlaceholder")}
        ref={inputRef}
        type="text"
        value={value}
      />
      <button
        aria-label={t("common.accessibility.clearSearch")}
        className={cn(
          "relative mr-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full before:absolute before:-inset-1 before:content-[''] md:size-10",
          "text-text-secondary transition-colors",
          "hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover",
          "outline-none focus-visible:bg-surface-hover"
        )}
        onClick={handleClose}
        type="button"
      >
        <XMarkIcon aria-hidden className="size-icon-sm" />
      </button>
    </div>
  );
};

export default memo(AccountFeedSearch);
