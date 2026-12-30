import { GlobeAltIcon } from "@heroicons/react/24/outline";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Join from "@/components/Shared/Group/Join";
import JoinWithRulesCheck from "@/components/Shared/Group/JoinWithRulesCheck";
import { AvatarImage } from "@/components/Shared/UI/Image";
import Select from "@/components/Shared/UI/Select";
import cn from "@/helpers/cn";
import {
  COMPOSER_FEED_PROFILE,
  isComposerFeedProfile,
  isComposerFeedUnset
} from "@/helpers/composerFeedDestination";
import { GROUP_ICON_SURFACE_CLASS } from "@/helpers/designSystem";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { isHiddenGroup } from "@/helpers/hiddenGroups";
import isSameAddress from "@/helpers/isSameAddress";
import { resolveGroupJoinAction } from "@/helpers/resolveGroupJoinAction";
import { useDebounce } from "@/hooks/browserHooks";
import useGroupOwnerHandles from "@/hooks/useGroupOwnerHandles";
import { useLocale } from "@/hooks/useLocale";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";
import {
  type GroupFragment,
  GroupsOrderBy,
  type GroupsRequest,
  PageSize,
  useGroupLazyQuery,
  useGroupsQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";

interface GroupFeedSelectorProps {
  selected?: string;
  onChange: (feed: string, groupAddress?: string) => void;
}

const DESTINATION_SEARCH_DEBOUNCE_MS = 300;
const DESTINATION_SEARCH_MIN_CHARS = 2;
/** Lens `PageSize` tops out at 50, so membership past the first page is walked by cursor. */
const MAX_EXTRA_GROUP_PAGES = 30;

const groupFeedAddress = (group: GroupFragment): string =>
  group.feed?.address?.trim() ?? "";

const canPostAsMember = (
  group: GroupFragment,
  memberAddresses: Set<string>
): boolean =>
  Boolean(group.operations?.isMember) ||
  memberAddresses.has(group.address.toLowerCase());

const rememberGroup = (
  byFeed: Map<string, GroupFragment>,
  group: GroupFragment
): void => {
  const feedAddress = groupFeedAddress(group);

  if (!feedAddress) {
    return;
  }

  const key = feedAddress.toLowerCase();
  const current = byFeed.get(key);

  if (
    !current ||
    (group.operations?.isMember && !current.operations?.isMember)
  ) {
    byFeed.set(key, group);
  }
};

const GroupFeedSelector = ({ selected, onChange }: GroupFeedSelectorProps) => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const [searchValue, setSearchValue] = useState("");
  const debouncedSearch = useDebounce(
    searchValue.trim(),
    DESTINATION_SEARCH_DEBOUNCE_MS
  );
  const canSearchAll = debouncedSearch.length >= DESTINATION_SEARCH_MIN_CHARS;

  const memberRequest: GroupsRequest = {
    filter: { member: currentAccount?.address },
    orderBy: GroupsOrderBy.LatestFirst,
    pageSize: PageSize.Fifty
  };
  const ownedRequest: GroupsRequest = {
    filter: {
      managedBy: {
        address: currentAccount?.address ?? "",
        includeOwners: true
      }
    },
    orderBy: GroupsOrderBy.LatestFirst,
    pageSize: PageSize.Fifty
  };
  const searchRequest: GroupsRequest = {
    filter: { searchQuery: debouncedSearch },
    orderBy: GroupsOrderBy.LatestFirst,
    pageSize: PageSize.Fifty
  };

  const {
    data: memberData,
    fetchMore: fetchMoreMembers,
    refetch: refetchMembers
  } = useGroupsQuery({
    skip: !currentAccount,
    variables: { request: memberRequest }
  });
  const { data: ownedData, fetchMore: fetchMoreOwned } = useGroupsQuery({
    skip: !currentAccount?.address,
    variables: { request: ownedRequest }
  });
  const accountKey = currentAccount?.address?.toLowerCase() ?? "";
  const pagedCursorsRef = useRef<{
    account: string;
    member: Set<string>;
    owned: Set<string>;
  }>({ account: "", member: new Set(), owned: new Set() });
  const memberCursor = memberData?.groups?.pageInfo?.next ?? null;
  const ownedCursor = ownedData?.groups?.pageInfo?.next ?? null;

  useEffect(() => {
    if (!accountKey || !memberCursor) {
      return;
    }

    if (pagedCursorsRef.current.account !== accountKey) {
      pagedCursorsRef.current = {
        account: accountKey,
        member: new Set(),
        owned: new Set()
      };
    }

    const seen = pagedCursorsRef.current.member;

    if (seen.has(memberCursor) || seen.size >= MAX_EXTRA_GROUP_PAGES) {
      return;
    }

    seen.add(memberCursor);
    void fetchMoreMembers({
      variables: { request: { ...memberRequest, cursor: memberCursor } }
    });
  }, [accountKey, fetchMoreMembers, memberCursor, memberRequest]);

  useEffect(() => {
    if (!accountKey || !ownedCursor) {
      return;
    }

    if (pagedCursorsRef.current.account !== accountKey) {
      pagedCursorsRef.current = {
        account: accountKey,
        member: new Set(),
        owned: new Set()
      };
    }

    const seen = pagedCursorsRef.current.owned;

    if (seen.has(ownedCursor) || seen.size >= MAX_EXTRA_GROUP_PAGES) {
      return;
    }

    seen.add(ownedCursor);
    void fetchMoreOwned({
      variables: { request: { ...ownedRequest, cursor: ownedCursor } }
    });
  }, [accountKey, fetchMoreOwned, ownedCursor, ownedRequest]);
  const [fetchGroup] = useGroupLazyQuery();
  const { data: searchData, loading: searchLoading } = useGroupsQuery({
    fetchPolicy: "cache-and-network",
    skip: !currentAccount || !canSearchAll,
    variables: { request: searchRequest }
  });

  const groupsByFeed = useMemo(() => {
    const memberGroups = memberData?.groups?.items ?? [];
    const ownedGroups = ownedData?.groups?.items ?? [];
    const searchedGroups = canSearchAll
      ? (searchData?.groups?.items ?? [])
      : [];
    const byFeed = new Map<string, GroupFragment>();

    for (const group of memberGroups) {
      rememberGroup(byFeed, group);
    }

    for (const group of ownedGroups) {
      rememberGroup(byFeed, group);
    }

    for (const group of searchedGroups) {
      rememberGroup(byFeed, group);
    }

    return byFeed;
  }, [
    canSearchAll,
    memberData?.groups?.items,
    ownedData?.groups?.items,
    searchData?.groups?.items
  ]);

  const listedGroups = useMemo(() => {
    // A hidden group stays only while it is the chosen target (composer opened
    // from its page), so the reader still sees where the post goes.
    const visible = [...groupsByFeed.values()].filter(
      (group) =>
        !isHiddenGroup(group.address) ||
        groupFeedAddress(group).toLowerCase() === selected?.toLowerCase()
    );

    return visible.toSorted((left, right) => {
      const leftOwned = isSameAddress(left.owner, currentAccount?.address)
        ? 0
        : 1;
      const rightOwned = isSameAddress(right.owner, currentAccount?.address)
        ? 0
        : 1;

      return leftOwned - rightOwned;
    });
  }, [currentAccount?.address, groupsByFeed, selected]);

  const ownerHandlesByAddress = useGroupOwnerHandles(listedGroups);

  const memberAddresses = useMemo(
    () =>
      new Set(
        (memberData?.groups?.items ?? []).map((group) =>
          group.address.toLowerCase()
        )
      ),
    [memberData?.groups?.items]
  );

  const handleJoinedGroup = useCallback(
    (group: GroupFragment) => {
      void (async () => {
        const result = await refetchMembers();
        const listed = (result.data?.groups?.items ?? []).some(
          (item) => item.address.toLowerCase() === group.address.toLowerCase()
        );
        let confirmed = listed;

        if (!confirmed) {
          const { data } = await fetchGroup({
            fetchPolicy: "network-only",
            variables: { request: { group: group.address } }
          });
          confirmed = Boolean(data?.group?.operations?.isMember);
        }

        if (!confirmed) {
          return;
        }

        const feedAddress = groupFeedAddress(group);

        if (!feedAddress) {
          return;
        }

        hapticSelection();
        onChange(feedAddress, group.address);
      })();
    },
    [fetchGroup, onChange, refetchMembers]
  );

  const options = useMemo(() => {
    const isUnset = isComposerFeedUnset(selected);
    const ownerTag = t("group.owner.label");

    const profileOption = {
      icon: currentAccount ? getAvatar(currentAccount) : undefined,
      label: t("home.composer.myProfile"),
      selected: !isUnset && isComposerFeedProfile(selected),
      value: COMPOSER_FEED_PROFILE
    };

    return [
      ...listedGroups.map((group) => {
        const isMember = canPostAsMember(group, memberAddresses);
        const isOwner = isSameAddress(group.owner, currentAccount?.address);
        const joinAction = resolveGroupJoinAction(group);
        const ownerCanAttemptJoin =
          isOwner &&
          !isMember &&
          !group.operations?.isBanned &&
          joinAction.kind === "blocked" &&
          joinAction.reason === "cannotJoin";
        const joinClassName = "min-h-8 px-2.5 text-xs";
        const localizedName = resolveSuggestedGroupCopy(
          group.address,
          locale
        )?.name;
        const rawName = group.metadata?.name;
        const displayName = localizedName || rawName || group.address;
        const ownerHandle = group.owner
          ? ownerHandlesByAddress[group.owner.toLowerCase()]
          : undefined;
        const subtitle =
          isOwner && ownerHandle ? `${ownerHandle} · ${ownerTag}` : ownerHandle;

        return {
          action: isMember ? undefined : ownerCanAttemptJoin ? (
            <Join
              className={joinClassName}
              group={group}
              onSuccess={() => handleJoinedGroup(group)}
              outline
              small
            />
          ) : (
            <JoinWithRulesCheck
              className={joinClassName}
              group={group}
              onSuccess={() => handleJoinedGroup(group)}
              outline
              small
            />
          ),
          disabled: !isMember,
          helper: isMember ? undefined : t("home.composer.joinCommunityToPost"),
          htmlLabel: <span className="font-bold">{displayName}</span>,
          icon: getAvatar(group),
          label: displayName,
          searchTerms:
            rawName && rawName !== displayName ? [rawName] : undefined,
          selected:
            groupFeedAddress(group).toLowerCase() === selected?.toLowerCase(),
          subtitle,
          subtitleNoTranslate: !isOwner,
          value: groupFeedAddress(group)
        };
      }),
      profileOption
    ];
  }, [
    currentAccount,
    handleJoinedGroup,
    listedGroups,
    locale,
    memberAddresses,
    ownerHandlesByAddress,
    selected,
    t
  ]);

  const selectedOption = options.find((option) => option.selected);
  const placeholderIcon = (
    <GlobeAltIcon aria-hidden className="size-icon-sm shrink-0" />
  );
  const selectedIcon = selectedOption?.icon ? (
    <AvatarImage
      alt=""
      className={cn(
        "size-4 shrink-0 border border-border-default",
        isComposerFeedProfile(selectedOption.value)
          ? "rounded-avatar bg-surface-raised object-cover"
          : cn("rounded-avatar object-contain", GROUP_ICON_SURFACE_CLASS)
      )}
      height={16}
      src={selectedOption.icon}
      width={16}
    />
  ) : null;

  if (!currentAccount) {
    return null;
  }

  return (
    <Select
      ariaLabel={t("home.composer.postTo")}
      buttonClassName={cn(
        "mb-1 inline-flex h-7 max-w-full items-center gap-1 self-start rounded-full border border-border-default bg-surface-inset px-2.5",
        "font-medium text-xs text-text-primary transition-colors",
        "hover:bg-surface-hover focus-visible:bg-surface-hover",
        "disabled:cursor-default disabled:opacity-50"
      )}
      chevronClassName="size-3.5 shrink-0 text-text-secondary"
      emptySearchMessage={t("home.composer.noMatchingCommunities")}
      iconClassName={`rounded-avatar object-contain scale-100 ${GROUP_ICON_SURFACE_CLASS}`}
      iconWrapperClassName="overflow-hidden rounded-avatar p-0"
      onChange={(value) => {
        hapticSelection();
        const nextFeed = value as string;

        if (isComposerFeedProfile(nextFeed)) {
          onChange(nextFeed);
          return;
        }

        const group = groupsByFeed.get(nextFeed.toLowerCase());

        if (!group || !canPostAsMember(group, memberAddresses)) {
          return;
        }

        onChange(nextFeed, group.address);
      }}
      onSearchChange={setSearchValue}
      options={options}
      optionsClassName="!w-80 !max-h-72 [mask-image:linear-gradient(to_bottom,#000_calc(100%-24px),transparent)]"
      placeholder={t("home.composer.selectDestination")}
      placeholderIcon={placeholderIcon}
      searchLoading={canSearchAll && searchLoading}
      selectedIcon={selectedIcon}
      showSearch
    />
  );
};

export default GroupFeedSelector;
