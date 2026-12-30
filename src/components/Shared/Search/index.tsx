import { useApolloClient } from "@apollo/client";
import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { XCircleIcon } from "@heroicons/react/24/solid";
import {
  type KeyboardEvent,
  type MouseEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { createPortal } from "react-dom";
import { useLocation, useNavigate, useSearchParams } from "react-router";
import { z } from "zod";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import SingleAccountShimmer from "@/components/Shared/Shimmer/SingleAccountShimmer";
import Card from "@/components/Shared/UI/Card";
import { Form, useZodForm } from "@/components/Shared/UI/Form";
import Input from "@/components/Shared/UI/Input";
import getAccount from "@/helpers//getAccount";
import cn from "@/helpers/cn";
import { resolveSearchTopicToken } from "@/helpers/extractHashtagsFromContent";
import { hapticSelection } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { normalizeAccountSearchQuery } from "@/helpers/normalizeSearchQuery";
import { prefetchSearchResults } from "@/helpers/prefetchSearchPostsQuery";
import { resolveDefaultSearchTab } from "@/helpers/resolveDefaultSearchTab";
import { rankAccountResults } from "@/helpers/search/rankAccountSearch";
import { registerSearchField } from "@/helpers/search/searchField";
import {
  SIDEBAR_SEARCH_CARD_CLASS,
  SIDEBAR_SEARCH_WELL_CLASS
} from "@/helpers/surfaceLayers";
import { useDebounce } from "@/hooks/browserHooks";
import useAccountSearchExtras from "@/hooks/useAccountSearchExtras";
import { useLocale } from "@/hooks/useLocale";
import {
  type AccountFragment,
  AccountsOrderBy,
  type AccountsRequest,
  PageSize,
  useAccountsLazyQuery
} from "@/indexer/generated";
import { useAccountLinkStore } from "@/store/non-persisted/navigation/useAccountLinkStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useSearchStore } from "@/store/persisted/useSearchStore";
import RecentSearches from "./RecentSearches";

const ACCOUNT_DROPDOWN_LIMIT = 10;

const LIVE_SEARCH_DEBOUNCE_MS = 250;

interface SearchProps {
  /** Compact field for the page title row. */
  compact?: boolean;
  /** When true, typing updates `/search?q=` live (debounced) instead of only on submit. */
  liveNavigate?: boolean;
  placeholder?: string;
}

interface DropdownPosition {
  left: number;
  top: number;
  width: number;
}

const Search = ({
  compact = false,
  liveNavigate = false,
  placeholder
}: SearchProps) => {
  const { t } = useLocale();
  const apolloClient = useApolloClient();
  const { currentAccount } = useAccountStore();
  const ValidationSchema = useMemo(
    () =>
      z.object({
        query: z
          .string()
          .trim()
          .min(1, { message: t("search.validation.queryMin") })
          .max(100, { message: t("search.validation.queryMax") })
      }),
    [t]
  );
  const { pathname } = useLocation();
  const searchPlaceholder = placeholder ?? t("sidebar.searchPlaceholder");
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const type = searchParams.get("type");
  const qParam = searchParams.get("q") ?? "";
  const { setCachedAccount } = useAccountLinkStore();
  const { addRecent } = useSearchStore();
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [searchResults, setAccounts] = useState<AccountFragment[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [dropdownPosition, setDropdownPosition] =
    useState<DropdownPosition | null>(null);
  const skipLiveNavigateRef = useRef(false);
  const lastEmittedQueryRef = useRef(qParam);
  const anchorRef = useRef<HTMLElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const form = useZodForm({
    defaultValues: { query: liveNavigate ? qParam : "" },
    schema: ValidationSchema
  });

  const query = form.watch("query");
  const topicToken = resolveSearchTopicToken(query.trim());
  // Live search waits for a short pause in typing. At 100ms every keystroke
  // of normal typing (150–250ms apart) became its own search, so "ethereum"
  // sent seven: "e", "et", "eth"… each one queued ahead of the one the reader
  // wanted. When the search does go out, the page first narrows the rows
  // already on screen to the new text, so nothing blanks while it loads.
  const debouncedSearchText = useDebounce(
    query,
    liveNavigate ? LIVE_SEARCH_DEBOUNCE_MS : 500
  );
  const isSearchPage = pathname === "/search";
  const shouldShowDropdown = !liveNavigate && !isSearchPage && showDropdown;
  const { extras, popularityOf, tierOf } = useAccountSearchExtras(
    normalizeAccountSearchQuery(debouncedSearchText),
    shouldShowDropdown
  );
  // Keyboard selection and the rows read this one list, so they agree.
  const accounts = useMemo(
    () =>
      searchResults.length || extras.length
        ? rankAccountResults([...searchResults, ...extras], {
            popularityOf,
            query: debouncedSearchText,
            tierOf
          }).slice(0, ACCOUNT_DROPDOWN_LIMIT)
        : searchResults,
    [debouncedSearchText, extras, popularityOf, searchResults, tierOf]
  );

  const handleReset = useCallback(() => {
    setShowDropdown(false);
    setAccounts([]);
    setActiveIndex(-1);
    form.reset({ query: "" });
    lastEmittedQueryRef.current = "";

    if (liveNavigate && isSearchPage && searchParams.get("q")) {
      skipLiveNavigateRef.current = true;
      lastEmittedQueryRef.current = "";
      const next = new URLSearchParams(searchParams);
      next.delete("q");
      setSearchParams(next, { replace: true });
    }
  }, [form, isSearchPage, liveNavigate, searchParams, setSearchParams]);

  const handleClearClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      hapticSelection();
      handleReset();
    },
    [handleReset]
  );

  const handleCancelSearch = useCallback(() => {
    hapticSelection();
    handleReset();
    setIsSearchFocused(false);
    const active = document.activeElement;
    if (active instanceof HTMLElement) {
      active.blur();
    }
  }, [handleReset]);

  const selectAccount = useCallback(
    (account: AccountFragment) => {
      hapticSelection();
      setCachedAccount(account);
      addRecent({ kind: "account", value: account.address });
      navigate(getAccount(account).link);
      handleReset();
      inputRef.current?.blur();
    },
    [addRecent, handleReset, navigate, setCachedAccount]
  );

  // `/` goes to the search field, the sidebar's or the page's own, unless
  // something is being typed.
  useEffect(() => {
    const handleGlobalKeyDown = (event: globalThis.KeyboardEvent) => {
      if (
        event.key !== "/" ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        event.defaultPrevented
      ) {
        return;
      }

      const target = event.target;

      if (
        target instanceof HTMLElement &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const input = inputRef.current;

      if (!input || input.offsetParent === null) {
        return;
      }

      event.preventDefault();
      input.focus();
    };

    window.addEventListener("keydown", handleGlobalKeyDown);

    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, []);

  // The page's own field answers the tab that leads here, tapped once more. With
  // a mouse and a keyboard it is ready to type in from the start; on a phone
  // that would bring up the keyboard before anything has been read.
  useEffect(() => {
    const input = inputRef.current;

    if (!liveNavigate || !input) {
      return;
    }

    if (
      !input.value &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      input.focus({ preventScroll: true });
    }

    return registerSearchField(input);
  }, [liveNavigate]);

  const handleQueryKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (shouldShowDropdown && accounts.length > 0) {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          setActiveIndex((prev) => (prev + 1) % accounts.length);
          return;
        }

        if (event.key === "ArrowUp") {
          event.preventDefault();
          setActiveIndex((prev) =>
            prev <= 0 ? accounts.length - 1 : prev - 1
          );
          return;
        }

        if (event.key === "Enter" && activeIndex >= 0) {
          const selected = accounts[activeIndex];

          if (selected) {
            event.preventDefault();
            selectAccount(selected);
            return;
          }
        }
      }

      if (event.key !== "Escape") {
        return;
      }

      event.preventDefault();

      if (liveNavigate) {
        handleCancelSearch();
        return;
      }

      handleReset();
      event.currentTarget.blur();
    },
    [
      accounts,
      activeIndex,
      handleCancelSearch,
      handleReset,
      liveNavigate,
      selectAccount,
      shouldShowDropdown
    ]
  );

  const [searchAccounts, { loading }] = useAccountsLazyQuery();

  const handleSubmit = useCallback(
    ({ query: submittedQuery }: z.infer<typeof ValidationSchema>) => {
      hapticSelection();
      const search = submittedQuery.trim();
      const tag = resolveSearchTopicToken(search);
      if (tag && search.startsWith("#")) {
        setShowDropdown(false);
        setAccounts([]);
        navigate(`/topic/${encodeURIComponent(tag)}`);
        return;
      }
      prefetchSearchResults(apolloClient, search, {
        includePosts: Boolean(currentAccount)
      });
      umami.track("search");
      const nextType = resolveDefaultSearchTab(search, type);
      addRecent({ kind: "query", value: search });
      navigate(`/search?q=${encodeURIComponent(search)}&type=${nextType}`, {
        // On the page itself the words are in the address already.
        replace: isSearchPage
      });
      setShowDropdown(false);
      setAccounts([]);

      // The keyboard goes, and what it covered can be read.
      if (isSearchPage) {
        inputRef.current?.blur();
      }
    },
    [addRecent, apolloClient, currentAccount, isSearchPage, navigate, type]
  );

  const handleShowDropdown = useCallback(() => {
    if (!liveNavigate) {
      setShowDropdown(true);
    }
  }, [liveNavigate]);

  const updateDropdownPosition = useCallback(() => {
    const anchor = anchorRef.current;

    if (!anchor || !shouldShowDropdown) {
      setDropdownPosition(null);
      return;
    }

    const rect = anchor.getBoundingClientRect();
    setDropdownPosition({
      left: rect.left,
      top: rect.bottom + 8,
      width: rect.width
    });
  }, [shouldShowDropdown]);

  useLayoutEffect(() => {
    updateDropdownPosition();
  }, [updateDropdownPosition, accounts.length, loading, query]);

  useEffect(() => {
    if (!shouldShowDropdown) {
      return;
    }

    const handleReposition = () => {
      updateDropdownPosition();
    };

    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [shouldShowDropdown, updateDropdownPosition]);

  useEffect(() => {
    if (!shouldShowDropdown) {
      return;
    }

    const handlePointerDown = (event: Event) => {
      const target = event.target as Node;

      if (
        anchorRef.current?.contains(target) ||
        dropdownRef.current?.contains(target)
      ) {
        return;
      }

      handleReset();
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("touchstart", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("touchstart", handlePointerDown);
    };
  }, [handleReset, shouldShowDropdown]);

  // Keep the search-page input in sync with external URL `q` changes
  // (back/forward, hashtag links). Do not overwrite in-progress typing
  // when the URL is still catching up to a debounced keystroke.
  useEffect(() => {
    if (!liveNavigate || !isSearchPage) {
      return;
    }

    if (qParam === lastEmittedQueryRef.current) {
      return;
    }

    lastEmittedQueryRef.current = qParam;
    skipLiveNavigateRef.current = true;
    form.setValue("query", qParam, { shouldValidate: false });
  }, [form, isSearchPage, liveNavigate, qParam]);

  // Live-update `/search` results as the user types.
  useEffect(() => {
    if (!liveNavigate || !isSearchPage) {
      return;
    }

    if (skipLiveNavigateRef.current) {
      skipLiveNavigateRef.current = false;
      return;
    }

    const searchText = debouncedSearchText.trim();
    const currentQ = (searchParams.get("q") ?? "").trim();

    if (searchText === currentQ) {
      return;
    }

    const next = new URLSearchParams(searchParams);

    if (searchText) {
      next.set("q", searchText);
      // Only set a default tab when missing; never override a user-selected tab.
      if (!next.get("type")) {
        next.set("type", resolveDefaultSearchTab(searchText, null));
      }
    } else {
      next.delete("q");
      if (!next.get("type")) {
        next.set("type", type ?? "accounts");
      }
    }

    lastEmittedQueryRef.current = searchText;
    setSearchParams(next, { replace: true });
  }, [
    debouncedSearchText,
    isSearchPage,
    liveNavigate,
    searchParams,
    setSearchParams,
    type
  ]);

  // Sidebar typeahead (not used on the dedicated search page).
  useEffect(() => {
    if (!shouldShowDropdown) {
      setAccounts([]);
      return;
    }

    const searchText = normalizeAccountSearchQuery(debouncedSearchText);
    if (!searchText) {
      setAccounts([]);
      return;
    }

    let cancelled = false;
    const request: AccountsRequest = {
      filter: { searchBy: { localNameQuery: searchText } },
      orderBy: AccountsOrderBy.BestMatch,
      pageSize: PageSize.Ten
    };

    searchAccounts({ variables: { request } }).then((res) => {
      if (!cancelled) {
        setAccounts(res.data?.accounts?.items ?? []);
        setActiveIndex(-1);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [debouncedSearchText, searchAccounts, shouldShowDropdown]);

  const dropdown =
    shouldShowDropdown && dropdownPosition
      ? createPortal(
          <div
            className="fixed z-top"
            ref={dropdownRef}
            style={{
              left: dropdownPosition.left,
              top: dropdownPosition.top,
              width: dropdownPosition.width
            }}
          >
            <Card
              className="max-h-[min(24rem,50dvh)] overflow-y-auto py-2 shadow-elevated"
              variant="panel"
            >
              {debouncedSearchText.trim() ? null : (
                <RecentSearches isCompact onPick={handleReset} />
              )}
              {loading ? (
                <div aria-busy="true">
                  {Array.from({ length: 4 }, (_, index) => (
                    <div
                      className="px-4 py-2"
                      key={`search-account-skeleton-${index}`}
                    >
                      <SingleAccountShimmer />
                    </div>
                  ))}
                  <span className="sr-only">{t("search.searchingUsers")}</span>
                </div>
              ) : (
                <>
                  {accounts.map((account, index) => (
                    <div
                      aria-selected={index === activeIndex}
                      className={cn(
                        "flex min-h-11 cursor-pointer items-center px-4 py-2 transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover",
                        index === activeIndex && "bg-surface-hover"
                      )}
                      key={account.address}
                      onMouseDown={(event) => {
                        event.preventDefault();
                        selectAccount(account);
                      }}
                      onMouseEnter={() => setActiveIndex(index)}
                      role="option"
                      tabIndex={-1}
                    >
                      <SingleAccount
                        account={account}
                        hideFollowButton
                        hideUnfollowButton
                        linkToAccount={false}
                        showUserPreview={false}
                      />
                    </div>
                  ))}
                  {accounts.length || !debouncedSearchText.trim() ? null : (
                    <div className="px-4 py-2 text-sm text-text-secondary">
                      {t("search.dropdownEmptyHint")}
                    </div>
                  )}
                </>
              )}
            </Card>
          </div>,
          document.body
        )
      : null;

  const queryField = form.register("query");
  const showShortcutHint =
    !compact && !liveNavigate && !query && !isSearchFocused;

  return (
    <div className="relative flex w-full items-center">
      <search
        className={cn(
          "relative w-full min-w-0 flex-1",
          !compact && SIDEBAR_SEARCH_CARD_CLASS
        )}
        ref={anchorRef}
      >
        <Form form={form} onSubmit={handleSubmit}>
          <Input
            aria-label={t("navbar.search")}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            className={cn(
              compact
                ? "h-9 min-h-9 px-0 py-0 text-[16px] leading-none md:h-10 md:min-h-10 lg:text-base"
                : "h-11 min-h-11 px-0 py-0 text-[16px] leading-snug lg:text-base",
              "text-ellipsis placeholder:text-text-secondary",
              topicToken && "text-brand-text"
            )}
            enterKeyHint="search"
            iconLeft={<MagnifyingGlassIcon aria-hidden />}
            iconRight={
              showShortcutHint ? (
                <kbd
                  aria-hidden
                  className="mr-3 hidden h-5 min-w-5 items-center justify-center rounded border border-border-default bg-surface-inset px-1.5 font-mono text-text-tertiary text-xs leading-none lg:inline-flex"
                >
                  /
                </kbd>
              ) : (
                <button
                  aria-label={t("search.clearQuery")}
                  className={cn(
                    compact
                      ? "relative flex size-9 items-center justify-center rounded-full before:absolute before:-inset-1 before:content-[''] md:size-10"
                      : "flex size-11 items-center justify-center rounded-full",
                    "text-text-secondary hover:text-text-primary",
                    FOCUS_RING_CLASS,
                    query ? "visible" : "pointer-events-none hidden"
                  )}
                  onClick={handleClearClick}
                  tabIndex={query ? 0 : -1}
                  type="button"
                >
                  <XCircleIcon aria-hidden />
                </button>
              )
            }
            inputMode="search"
            onClick={handleShowDropdown}
            placeholder={searchPlaceholder}
            spellCheck={false}
            translate={topicToken ? "no" : undefined}
            type="search"
            wrapperClassName={cn(
              compact
                ? cn(
                    // Grey at rest; white with a lit edge once it is written in.
                    "min-h-9 rounded-full border-0 bg-surface-inset shadow-none transition-[background-color,box-shadow] focus-within:bg-surface-raised md:min-h-10",
                    "[&>span:first-child]:pr-2 [&>span:first-child]:pl-3 [&>span:last-child]:pr-0",
                    "[&_svg]:size-icon-md"
                  )
                : SIDEBAR_SEARCH_WELL_CLASS,
              !compact &&
                "gap-2 [&>span:first-child]:pl-3.5 [&>span:last-child]:pr-0"
            )}
            {...queryField}
            onBlur={(event) => {
              queryField.onBlur(event);
              window.setTimeout(() => setIsSearchFocused(false), 120);
            }}
            onFocus={() => {
              handleShowDropdown();
              setIsSearchFocused(true);
            }}
            onKeyDown={handleQueryKeyDown}
            ref={(node) => {
              queryField.ref(node);
              inputRef.current = node;
            }}
          />
        </Form>
        {dropdown}
      </search>
      {liveNavigate && !compact ? (
        <button
          aria-hidden={!isSearchFocused}
          aria-label={t("search.cancel")}
          className={cn(
            "inline-flex min-h-11 shrink-0 items-center overflow-hidden whitespace-nowrap",
            "text-brand-text text-lg leading-snug",
            "transition-[max-width,opacity,margin,padding] duration-200 ease-standard",
            FOCUS_RING_CLASS,
            "active:opacity-50 motion-reduce:active:opacity-100",
            isSearchFocused
              ? "ml-2 max-w-32 px-1 opacity-100"
              : "pointer-events-none ml-0 max-w-0 px-0 opacity-0"
          )}
          onClick={handleCancelSearch}
          onMouseDown={(event) => event.preventDefault()}
          tabIndex={isSearchFocused ? 0 : -1}
          type="button"
        >
          {t("search.cancel")}
        </button>
      ) : null}
    </div>
  );
};

export default Search;
