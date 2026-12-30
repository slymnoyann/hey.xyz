import {
  ChatBubbleLeftRightIcon,
  ClockIcon,
  UserIcon
} from "@heroicons/react/20/solid";
import {
  AutocompleteEmpty,
  AutocompleteItem,
  AutocompleteList
} from "prosekit/react/autocomplete";
import { Fragment, type ReactNode, useEffect, useRef } from "react";
import { PremiumSealIcon } from "@/components/Premium/PremiumBadge";
import Skeleton from "@/components/Shared/Skeleton";
import { AvatarImage } from "@/components/Shared/UI/Image";
import Spinner from "@/components/Shared/UI/Spinner";
import { isActivePremiumTier, PREMIUM_TIER_KEYS } from "@/data/premium";
import cn from "@/helpers/cn";
import { formatDisplayCount } from "@/helpers/formatDisplayCount";
import type { MentionSuggestion } from "@/hooks/prosekit/useMentionSuggestions";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";

interface MentionSuggestionListProps {
  isLoading: boolean;
  isMobile?: boolean;
  isSearching?: boolean;
  onValueChange?: (address: string) => void;
  query: string;
  results: MentionSuggestion[];
}

type MentionSource = MentionSuggestion["source"];

const SOURCE_LABEL_KEY: Partial<Record<MentionSource, TranslationKey>> = {
  following: "home.composer.mention.following",
  recent: "home.composer.mention.recent",
  thread: "home.composer.mention.thread"
};

const SOURCE_ICON: Partial<Record<MentionSource, typeof UserIcon>> = {
  following: UserIcon,
  recent: ClockIcon,
  thread: ChatBubbleLeftRightIcon
};

/** `@handle` for Lens names; `#0x…` address fallbacks keep their prefix. */
const formatHandle = (username: string): string =>
  username.startsWith("#") || username.startsWith("@")
    ? username
    : `@${username}`;

const foldForMatch = (value: string): string =>
  value.toLocaleLowerCase().replace(/ı/g, "i");

/** Bold the first place the typed text appears, so the match is easy to spot. */
const HighlightMatch = ({ query, text }: { query: string; text: string }) => {
  const needle = foldForMatch(query.replace(/^@+/, "").trim());

  if (!needle) {
    return <>{text}</>;
  }

  const index = foldForMatch(text).indexOf(needle);

  if (index < 0 || foldForMatch(text).length !== text.length) {
    return <>{text}</>;
  }

  return (
    <>
      {text.slice(0, index)}
      <mark className="bg-transparent font-bold text-text-primary">
        {text.slice(index, index + needle.length)}
      </mark>
      {text.slice(index + needle.length)}
    </>
  );
};

const SectionHeader = ({ children }: { children: ReactNode }) => (
  <div
    className="px-3 pt-2.5 pb-1 font-medium text-text-secondary text-xs"
    role="presentation"
  >
    {children}
  </div>
);

const MentionSuggestionRow = ({
  isMobile = false,
  query,
  showSourceIcon,
  suggestion
}: {
  isMobile?: boolean;
  query: string;
  showSourceIcon: boolean;
  suggestion: MentionSuggestion;
}) => {
  const { t } = useLocale();
  const labelKey = SOURCE_LABEL_KEY[suggestion.source];
  const SourceIcon = SOURCE_ICON[suggestion.source];
  const handle = formatHandle(suggestion.username);
  const premiumTier =
    suggestion.premiumTier !== undefined &&
    isActivePremiumTier(suggestion.premiumTier)
      ? suggestion.premiumTier
      : null;

  return (
    <>
      <AvatarImage
        alt=""
        className={cn(
          "shrink-0 rounded-avatar border border-border-default bg-surface-inset",
          isMobile ? "size-10" : "size-8"
        )}
        height={isMobile ? 40 : 32}
        src={suggestion.picture}
        width={isMobile ? 40 : 32}
      />
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1 font-bold leading-snug">
          <span className="truncate">
            <HighlightMatch query={query} text={suggestion.name} />
          </span>
          {premiumTier ? (
            <PremiumSealIcon
              altText={t(
                `premium.tiers.${PREMIUM_TIER_KEYS[premiumTier]}` as TranslationKey
              )}
              className="size-icon-sm shrink-0"
              tier={premiumTier}
            />
          ) : null}
        </div>
        <div className="flex min-w-0 items-center gap-1.5 text-sm text-text-secondary leading-snug">
          <span className="truncate">
            <HighlightMatch query={query} text={handle} />
          </span>
          {typeof suggestion.followers === "number" &&
          suggestion.followers > 0 ? (
            <span className="shrink-0 whitespace-nowrap">
              <span aria-hidden>· </span>
              {formatDisplayCount(suggestion.followers)}{" "}
              {t("account.followers").toLocaleLowerCase()}
            </span>
          ) : null}
        </div>
      </div>
      {showSourceIcon && SourceIcon && labelKey ? (
        <span className="flex shrink-0 items-center text-text-secondary">
          <SourceIcon aria-hidden className="size-icon-sm" />
          <span className="sr-only">{t(labelKey)}</span>
        </span>
      ) : null}
    </>
  );
};

const TAP_SLOP_PX = 10;

/**
 * The listbox picks a row on pointerdown, so on a phone a finger that only
 * wanted to scroll the list inserted whoever it landed on. Touch now picks
 * on a tap that did not move; mouse and pen keep the listbox's behaviour.
 * The listeners are native (React's stopPropagation runs too late to keep
 * the event from the listbox item), and mousedown is cancelled so the
 * editor keeps focus and the phone keyboard stays up.
 */
const TouchSafeRow = ({
  address,
  children,
  className,
  onSelect
}: {
  address: string;
  children: ReactNode;
  className: string;
  onSelect?: (address: string) => void;
}) => {
  const rowRef = useRef<HTMLDivElement>(null);
  const onSelectRef = useRef(onSelect);
  onSelectRef.current = onSelect;

  useEffect(() => {
    const row = rowRef.current;

    if (!row) {
      return;
    }

    let start: { x: number; y: number } | null = null;

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") {
        start = null;
        return;
      }

      event.stopPropagation();
      start = { x: event.clientX, y: event.clientY };
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (
        start &&
        (Math.abs(event.clientX - start.x) > TAP_SLOP_PX ||
          Math.abs(event.clientY - start.y) > TAP_SLOP_PX)
      ) {
        start = null;
      }
    };

    const handleMouseDown = (event: MouseEvent) => {
      event.preventDefault();
    };

    const handleClick = (event: MouseEvent) => {
      if (!start) {
        return;
      }

      const moved =
        Math.abs(event.clientX - start.x) > TAP_SLOP_PX ||
        Math.abs(event.clientY - start.y) > TAP_SLOP_PX;
      start = null;
      event.stopPropagation();

      if (!moved) {
        onSelectRef.current?.(address);
      }
    };

    const handleCancel = () => {
      start = null;
    };

    row.addEventListener("pointerdown", handlePointerDown);
    row.addEventListener("pointermove", handlePointerMove);
    row.addEventListener("pointercancel", handleCancel);
    row.addEventListener("mousedown", handleMouseDown);
    row.addEventListener("click", handleClick);

    return () => {
      row.removeEventListener("pointerdown", handlePointerDown);
      row.removeEventListener("pointermove", handlePointerMove);
      row.removeEventListener("pointercancel", handleCancel);
      row.removeEventListener("mousedown", handleMouseDown);
      row.removeEventListener("click", handleClick);
    };
  }, [address]);

  return (
    <div className={className} ref={rowRef}>
      {children}
    </div>
  );
};

const MentionSuggestionList = ({
  isLoading,
  isMobile = false,
  isSearching = false,
  onValueChange,
  query,
  results
}: MentionSuggestionListProps) => {
  const { t } = useLocale();
  const hasQuery = Boolean(query.trim());
  const rowClassName = cn(
    "flex w-full items-center gap-3 px-3 text-left text-text-primary",
    isMobile ? "min-h-14 py-2" : "min-h-12 py-2"
  );
  const itemClassName =
    "focusable-dropdown-item block w-full cursor-pointer rounded-control";

  if (isLoading && !results.length) {
    return (
      <div aria-busy="true" className="py-1">
        <p className="sr-only">{t("home.composer.mention.loading")}</p>
        {Array.from({ length: 3 }).map((_, index) => (
          <div className={rowClassName} key={`mention-shimmer-${index}`}>
            <Skeleton
              className={cn(
                "rounded-full border border-border-default",
                isMobile ? "size-10" : "size-8"
              )}
            />
            <div className="flex flex-1 flex-col gap-1.5">
              <Skeleton className="h-3.5 w-28 rounded" />
              <Skeleton className="h-3 w-20 rounded" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (!results.length) {
    return (
      <AutocompleteEmpty className="px-3 py-4 text-center text-sm text-text-secondary">
        {t("home.composer.mention.empty")}
      </AutocompleteEmpty>
    );
  }

  return (
    <AutocompleteList
      className={cn(
        "block overflow-y-auto overscroll-contain p-1",
        isMobile ? "max-h-[min(17.5rem,38dvh)]" : "max-h-80"
      )}
      filter={null}
      onValueChange={onValueChange}
    >
      {results.map((suggestion, index) => {
        const previous = results[index - 1];
        const headerKey = hasQuery
          ? undefined
          : SOURCE_LABEL_KEY[suggestion.source];
        const showHeader =
          Boolean(headerKey) && previous?.source !== suggestion.source;

        return (
          <Fragment key={suggestion.address}>
            {showHeader && headerKey ? (
              <SectionHeader>{t(headerKey)}</SectionHeader>
            ) : null}
            <AutocompleteItem
              className={itemClassName}
              data-mention-address={suggestion.address}
              value={suggestion.address}
            >
              <TouchSafeRow
                address={suggestion.address}
                className={rowClassName}
                onSelect={onValueChange}
              >
                <MentionSuggestionRow
                  isMobile={isMobile}
                  query={query}
                  showSourceIcon={hasQuery}
                  suggestion={suggestion}
                />
              </TouchSafeRow>
            </AutocompleteItem>
          </Fragment>
        );
      })}
      {isSearching && hasQuery ? (
        <div
          aria-live="polite"
          className="flex items-center gap-2 px-3 py-2 text-sm text-text-secondary"
          role="presentation"
        >
          <Spinner size="xs" />
          <span>{t("home.composer.mention.loading")}</span>
        </div>
      ) : null}
    </AutocompleteList>
  );
};

export default MentionSuggestionList;
