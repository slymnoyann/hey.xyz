import { useEffect, useMemo, useRef, useState } from "react";
import type { PremiumTierValue } from "@/data/premium";
import getAccount from "@/helpers/getAccount";
import getAvatar from "@/helpers/getAvatar";
import { normalizeAccountMentionHandle } from "@/helpers/prosekit/mentionMarkdown";
import {
  getRecentMentionAccounts,
  type StoredMentionAccount
} from "@/helpers/recentMentionAccounts";
import { rankAccountSearch } from "@/helpers/search/rankAccountSearch";
import { useDebounce } from "@/hooks/browserHooks";
import useMentionRankingSignals, {
  type MentionRankingSignals
} from "@/hooks/prosekit/useMentionRankingSignals";
import useAccountSearchExtras from "@/hooks/useAccountSearchExtras";
import {
  type AccountFragment,
  AccountsOrderBy,
  PageSize,
  useAccountsLazyQuery,
  useFollowingQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const DEBOUNCE_MS = 200;
export const MENTION_SUGGESTION_MIN_QUERY_LENGTH = 0;
export const MENTION_SUGGESTION_LIMIT = 8;
/**
 * Phones used to get two rows, so anyone past the second guess meant typing
 * more. The list now scrolls inside the composer sheet, so it can carry as
 * many as the desktop menu.
 */
export const MOBILE_MENTION_SUGGESTION_LIMIT = 8;

type MentionSuggestionSource = "following" | "recent" | "search" | "thread";

export interface MentionSuggestion {
  address: string;
  /** Global-graph followers, once read. */
  followers?: number;
  premiumTier?: PremiumTierValue;
  name: string;
  picture: string;
  source: MentionSuggestionSource;
  username: string;
}

const normalizeMentionQuery = (query: string): string =>
  normalizeAccountMentionHandle(query).toLowerCase();

const toMentionSuggestion = (
  account: AccountFragment,
  source: MentionSuggestionSource
): MentionSuggestion => {
  const info = getAccount(account);

  return {
    address: account.address,
    name: info.name,
    picture: getAvatar(account),
    source,
    username: info.username
  };
};

const storedToSuggestion = (
  stored: StoredMentionAccount
): MentionSuggestion => ({
  address: stored.address,
  name: stored.name,
  picture: stored.picture,
  source: "recent",
  username: stored.username
});

const matchesMentionQuery = (
  suggestion: MentionSuggestion,
  query: string
): boolean => {
  if (!query) {
    return true;
  }

  const normalizedQuery = normalizeMentionQuery(query);
  const localName = normalizeMentionQuery(suggestion.username);

  return (
    localName.includes(normalizedQuery) ||
    suggestion.name.toLowerCase().includes(normalizedQuery)
  );
};

const dedupeSuggestions = (
  suggestions: MentionSuggestion[]
): MentionSuggestion[] => {
  const seen = new Set<string>();
  const next: MentionSuggestion[] = [];

  for (const suggestion of suggestions) {
    const key = suggestion.address.toLowerCase();

    if (seen.has(key)) {
      continue;
    }

    seen.add(key);
    next.push(suggestion);
  }

  return next;
};

const sourceRank: Record<MentionSuggestionSource, number> = {
  following: 1,
  recent: 2,
  search: 3,
  thread: 0
};

/**
 * The account ranking used by every search on Hey (`rankAccountSearch`): a
 * handle typed in full, then premium members by tier (Ultra, Pro, Basic) that
 * really match, then how well the text matches, then people from this thread,
 * recent mentions and follows, then follower count. Lens' typo-tolerant hits
 * that do not contain the text sink to the bottom instead of being lifted by
 * their follower count. The list highlights by account, so a highlighted
 * person stays highlighted if a row moves when counts arrive.
 */
const rankBySignals = (
  suggestions: MentionSuggestion[],
  query: string,
  signals: MentionRankingSignals
): MentionSuggestion[] =>
  rankAccountSearch(suggestions, {
    addressOf: (suggestion) => suggestion.address,
    affinityOf: (suggestion) => sourceRank[suggestion.source],
    fieldsOf: (suggestion) => ({
      handle: normalizeMentionQuery(suggestion.username),
      name: suggestion.name
    }),
    popularityOf: (suggestion) => signals.followersOf(suggestion.address),
    query: normalizeMentionQuery(query),
    tierOf: signals.tierOf
  }).map(({ item, tier }) => ({
    ...item,
    followers: signals.followersOf(item.address),
    premiumTier: tier
  }));

/**
 * The row Enter picks when no row is highlighted: the top row as shown, so
 * what the reader sees first is what gets inserted.
 */
export const findMentionSuggestionForEnter = (
  suggestions: MentionSuggestion[],
  _query?: string
): MentionSuggestion | null => suggestions[0] ?? null;

interface UseMentionSuggestionsOptions {
  limit?: number;
  mentionedAddresses?: readonly string[];
  minQueryLength?: number;
  query: string;
  recentRevision?: number;
  threadSuggestions?: readonly MentionSuggestion[];
}

interface UseMentionSuggestionsResult {
  isLoading: boolean;
  isSearching: boolean;
  results: MentionSuggestion[];
}

const useMentionSuggestions = ({
  limit = MENTION_SUGGESTION_LIMIT,
  mentionedAddresses = [],
  minQueryLength = 0,
  query,
  recentRevision = 0,
  threadSuggestions = []
}: UseMentionSuggestionsOptions): UseMentionSuggestionsResult => {
  const { currentAccount } = useAccountStore();
  const viewerAddress = currentAccount?.address?.toLowerCase();
  const trimmedQuery = query.trim().replace(/^@+/, "");
  const isBelowMinQueryLength = trimmedQuery.length < minQueryLength;
  const debouncedQuery = useDebounce(trimmedQuery, DEBOUNCE_MS);
  const [searchResults, setSearchResults] = useState<MentionSuggestion[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const searchRequestIdRef = useRef(0);
  const [searchAccounts] = useAccountsLazyQuery();
  const { extras } = useAccountSearchExtras(
    isBelowMinQueryLength ? "" : debouncedQuery,
    Boolean(currentAccount?.address)
  );
  // Popular accounts and premium members Lens' best match left out.
  const extraSuggestions = useMemo(
    () =>
      extras
        .filter(
          (account) =>
            (!viewerAddress ||
              account.address.toLowerCase() !== viewerAddress) &&
            !account.operations?.isBlockedByMe &&
            !account.operations?.hasBlockedMe
        )
        .map((account) => toMentionSuggestion(account, "search")),
    [extras, viewerAddress]
  );
  const threadAddressSet = useMemo(() => {
    const addresses = new Set(
      mentionedAddresses.map((address) => address.toLowerCase())
    );

    for (const suggestion of threadSuggestions) {
      addresses.add(suggestion.address.toLowerCase());
    }

    return addresses;
  }, [mentionedAddresses, threadSuggestions]);

  const { data: followingData, loading: isFollowingLoading } =
    useFollowingQuery({
      fetchPolicy: "cache-first",
      skip: !currentAccount?.address,
      variables: {
        request: {
          account: currentAccount?.address ?? "",
          pageSize: PageSize.Fifty
        }
      }
    });

  const followingSuggestions = useMemo(() => {
    return (followingData?.following?.items ?? [])
      .map((item) => item.following)
      .filter(
        (account): account is AccountFragment =>
          Boolean(account) &&
          Boolean(account.address) &&
          (!viewerAddress || account.address.toLowerCase() !== viewerAddress) &&
          !account.operations?.isBlockedByMe &&
          !account.operations?.hasBlockedMe
      )
      .map((account) => toMentionSuggestion(account, "following"));
  }, [followingData?.following?.items, viewerAddress]);

  const promoteThreadSource = (
    suggestion: MentionSuggestion
  ): MentionSuggestion => {
    if (
      suggestion.source === "thread" ||
      !threadAddressSet.has(suggestion.address.toLowerCase())
    ) {
      return suggestion;
    }

    return { ...suggestion, source: "thread" };
  };

  useEffect(() => {
    if (!debouncedQuery || isBelowMinQueryLength) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    const requestId = ++searchRequestIdRef.current;
    setIsSearching(true);

    searchAccounts({
      fetchPolicy: "cache-first",
      variables: {
        request: {
          filter: { searchBy: { localNameQuery: debouncedQuery } },
          orderBy: AccountsOrderBy.BestMatch,
          pageSize: PageSize.Ten
        }
      }
    })
      .then(({ data }) => {
        if (requestId !== searchRequestIdRef.current) {
          return;
        }

        const accounts = (data?.accounts?.items ?? [])
          .filter(
            (account) =>
              (!viewerAddress ||
                account.address.toLowerCase() !== viewerAddress) &&
              !account.operations?.isBlockedByMe &&
              !account.operations?.hasBlockedMe
          )
          .map((account) => toMentionSuggestion(account, "search"));

        setSearchResults(accounts);
      })
      .finally(() => {
        if (requestId === searchRequestIdRef.current) {
          setIsSearching(false);
        }
      });
  }, [debouncedQuery, isBelowMinQueryLength, searchAccounts, viewerAddress]);

  // Everyone who could be suggested, before ranking and the row limit.
  // Without a query they stay grouped (conversation, recent, following) and
  // are ranked inside each group; with a query they are ranked together.
  const candidates = useMemo(() => {
    if (isBelowMinQueryLength) {
      return { groups: [] as MentionSuggestion[][], typed: false };
    }

    const recentSuggestions = getRecentMentionAccounts()
      .map(storedToSuggestion)
      .filter(
        (suggestion) =>
          !viewerAddress || suggestion.address.toLowerCase() !== viewerAddress
      )
      .filter((suggestion) => matchesMentionQuery(suggestion, trimmedQuery));

    const followingMatches = followingSuggestions.filter((suggestion) =>
      matchesMentionQuery(suggestion, trimmedQuery)
    );
    const threadMatches = threadSuggestions
      .filter(
        (suggestion) =>
          !viewerAddress || suggestion.address.toLowerCase() !== viewerAddress
      )
      .filter((suggestion) => matchesMentionQuery(suggestion, trimmedQuery))
      .map((suggestion) => ({ ...suggestion, source: "thread" as const }));

    if (!trimmedQuery) {
      const all = dedupeSuggestions(
        [
          ...threadMatches,
          ...recentSuggestions.slice(0, 5),
          ...followingMatches
        ].map(promoteThreadSource)
      );

      return {
        groups: (["thread", "recent", "following"] as const).map((source) =>
          all.filter((suggestion) => suggestion.source === source)
        ),
        typed: false
      };
    }

    const search =
      debouncedQuery === trimmedQuery
        ? [...searchResults, ...extraSuggestions]
        : [];

    return {
      groups: [
        dedupeSuggestions(
          [
            ...threadMatches,
            ...recentSuggestions,
            ...followingMatches,
            ...search
          ].map(promoteThreadSource)
        )
      ],
      typed: true
    };
  }, [
    debouncedQuery,
    extraSuggestions,
    followingSuggestions,
    isBelowMinQueryLength,
    recentRevision,
    searchResults,
    threadAddressSet,
    threadSuggestions,
    trimmedQuery,
    viewerAddress
  ]);

  const candidateAddresses = useMemo(
    () =>
      candidates.groups.flatMap((group) =>
        group.map((suggestion) => suggestion.address)
      ),
    [candidates]
  );
  const signals = useMentionRankingSignals(
    candidateAddresses,
    Boolean(currentAccount?.address)
  );

  const results = useMemo(() => {
    if (candidates.typed) {
      return rankBySignals(
        candidates.groups[0] ?? [],
        trimmedQuery,
        signals
      ).slice(0, limit);
    }

    const threadCount = candidates.groups[0]?.length ?? 0;

    return candidates.groups
      .flatMap((group) => rankBySignals(group, "", signals))
      .slice(0, Math.max(limit, threadCount));
  }, [candidates, limit, signals, trimmedQuery]);

  const isDebouncing = Boolean(trimmedQuery) && debouncedQuery !== trimmedQuery;
  const isLoading = isBelowMinQueryLength
    ? false
    : isDebouncing ||
      isSearching ||
      (!trimmedQuery &&
        isFollowingLoading &&
        followingSuggestions.length === 0 &&
        threadSuggestions.length === 0 &&
        getRecentMentionAccounts().length === 0);

  return {
    isLoading,
    isSearching,
    results
  };
};

export default useMentionSuggestions;
