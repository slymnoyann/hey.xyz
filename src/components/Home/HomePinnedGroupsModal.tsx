import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import Skeleton from "@/components/Shared/Skeleton";
import { AvatarImage } from "@/components/Shared/UI/Image";
import Input from "@/components/Shared/UI/Input";
import Modal from "@/components/Shared/UI/Modal";
import Toggle from "@/components/Shared/UI/Toggle";
import cn from "@/helpers/cn";
import { GROUP_ICON_SURFACE_CLASS } from "@/helpers/designSystem";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { withoutHiddenGroups } from "@/helpers/hiddenGroups";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import {
  type GroupFragment,
  GroupsOrderBy,
  type GroupsRequest,
  PageSize,
  useGroupsQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import {
  type PinnedHomeGroupFeed,
  useHomePinnedGroupFeedsStore
} from "@/store/persisted/useHomePinnedGroupFeedsStore";
import { useHomeTabStore } from "@/store/persisted/useHomeTabStore";

interface HomePinnedGroupsModalProps {
  onClose: () => void;
  show: boolean;
}

interface PinnedFeedRowProps {
  ariaLabel: string;
  disabled?: boolean;
  name: string;
  on: boolean;
  onToggle: (next: boolean) => void;
  src: string;
}

const PinnedFeedRow = ({
  ariaLabel,
  disabled = false,
  name,
  on,
  onToggle,
  src
}: PinnedFeedRowProps) => (
  <li
    className={cn(
      "flex items-center gap-3 rounded-control px-2 py-2 transition-colors duration-150 ease-standard",
      disabled
        ? "cursor-not-allowed opacity-60"
        : "cursor-pointer focus-within:bg-surface-hover hover:bg-surface-hover"
    )}
    onClick={(event) => {
      if (disabled) {
        return;
      }

      if (
        event.target instanceof Element &&
        event.target.closest("button, [role='switch']")
      ) {
        return;
      }

      hapticSelection();
      onToggle(!on);
    }}
  >
    <AvatarImage
      alt=""
      className={cn(
        "size-9 shrink-0 rounded-control border border-border-default object-contain",
        GROUP_ICON_SURFACE_CLASS
      )}
      height={36}
      src={src}
      width={36}
    />
    <div className="min-w-0 flex-1">
      <p className="truncate font-bold text-sm">{name}</p>
    </div>
    <Toggle
      ariaLabel={ariaLabel}
      disabled={disabled}
      on={on}
      setOn={onToggle}
    />
  </li>
);

const HomePinnedGroupsModal = ({
  onClose,
  show
}: HomePinnedGroupsModalProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const accountAddress = currentAccount?.address;
  const accountKey = accountAddress?.toLowerCase();
  const { byAccount, pinGroup, unpinGroup } = useHomePinnedGroupFeedsStore();
  const { activeGroupAddress, setActiveGroupAddress } = useHomeTabStore();
  const [searchQuery, setSearchQuery] = useState("");
  const pinnedGroups = accountKey ? (byAccount[accountKey] ?? []) : [];
  const pinnedAddressSet = useMemo(
    () => new Set(pinnedGroups.map((group) => group.address)),
    [pinnedGroups]
  );

  useEffect(() => {
    if (!show) {
      setSearchQuery("");
    }
  }, [show]);

  const request: GroupsRequest = useMemo(
    () => ({
      filter: { member: accountAddress },
      orderBy: GroupsOrderBy.LatestFirst,
      pageSize: PageSize.Fifty
    }),
    [accountAddress]
  );

  const { data, loading } = useGroupsQuery({
    skip: !accountAddress || !show,
    variables: { request }
  });

  const groups = useMemo(
    () => withoutHiddenGroups((data?.groups?.items ?? []) as GroupFragment[]),
    [data?.groups?.items]
  );

  const filteredGroups = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();
    if (!needle) {
      return groups;
    }

    return groups.filter((group) => {
      const name = (
        group.metadata?.name?.trim() || group.address
      ).toLowerCase();
      return name.includes(needle);
    });
  }, [groups, searchQuery]);

  const pinnedJoinedCount = useMemo(
    () =>
      groups.filter((group) =>
        pinnedAddressSet.has(group.address.toLowerCase())
      ).length,
    [groups, pinnedAddressSet]
  );

  const handleToggle = (group: GroupFragment, nextPinned: boolean) => {
    if (!accountAddress) {
      return;
    }

    const address = group.address.toLowerCase();
    const feedAddress = group.feed?.address?.toLowerCase();

    if (!feedAddress) {
      return;
    }

    if (nextPinned) {
      const payload: PinnedHomeGroupFeed = {
        address,
        feedAddress,
        name: group.metadata?.name?.trim() || address
      };
      pinGroup(accountAddress, payload);
      return;
    }

    unpinGroup(accountAddress, address);

    if (activeGroupAddress === address) {
      setActiveGroupAddress(null);
    }
  };

  return (
    <Modal
      onClose={onClose}
      show={show}
      size="sm"
      title={t("home.feed.manageGroupFeedsTitle")}
    >
      <div className="space-y-4 p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-sm text-text-secondary">
            {t("home.feed.manageGroupFeedsHint")}
          </p>
          {groups.length > 0 ? (
            <span className="shrink-0 rounded-full bg-surface-inset px-2.5 py-0.5 font-semibold text-text-secondary text-xs tabular-nums">
              {`${pinnedJoinedCount}/${groups.length}`}
            </span>
          ) : null}
        </div>
        {groups.length >= 6 ? (
          <Input
            aria-label={t("lifi.search")}
            className="h-10 min-h-10 py-0 pr-3 pl-2 text-sm"
            iconLeft={
              <MagnifyingGlassIcon
                aria-hidden
                className="size-icon-sm text-text-tertiary"
              />
            }
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={t("lifi.search")}
            type="search"
            value={searchQuery}
          />
        ) : null}
        {loading ? (
          <ul aria-busy="true" className="space-y-1">
            {Array.from({ length: 4 }, (_, index) => (
              <li
                className="flex items-center gap-3 px-2 py-2"
                key={`pinned-group-skeleton-${index}`}
              >
                <Skeleton className="size-9 shrink-0 rounded-control" />
                <Skeleton className="h-4 max-w-[10rem] flex-1 rounded" />
                <Skeleton className="ml-auto h-6 w-11 shrink-0 rounded-full" />
              </li>
            ))}
          </ul>
        ) : groups.length === 0 ? (
          <div
            className={cn(
              "flex flex-col items-start gap-3 rounded-control p-4",
              SURFACE_INSET_CLASS
            )}
          >
            <p className="text-sm text-text-secondary">
              {t("home.feed.noJoinedGroups")}
            </p>
            <Link
              className={cn(
                "inline-flex min-h-9 items-center justify-center rounded-full bg-brand-600 px-4 py-1.5 font-semibold text-sm text-white transition-colors duration-150 ease-standard hover:bg-brand-700",
                FOCUS_RING_CLASS
              )}
              onClick={() => {
                hapticSelection();
                onClose();
              }}
              to="/community"
            >
              {t("navbar.groups")}
            </Link>
          </div>
        ) : filteredGroups.length === 0 ? (
          <p className="py-4 text-center text-sm text-text-secondary">
            {t("shared.search.noMatchingResults")}
          </p>
        ) : (
          <ul className="max-h-[min(24rem,60vh)] space-y-1 overflow-y-auto">
            {filteredGroups.map((group) => {
              const address = group.address.toLowerCase();
              const name = group.metadata?.name?.trim() || address;
              const canPin = Boolean(group.feed?.address);

              return (
                <PinnedFeedRow
                  ariaLabel={t("home.feed.pinnedGroupFeedAria").replace(
                    "{name}",
                    name
                  )}
                  disabled={!canPin}
                  key={address}
                  name={name}
                  on={pinnedAddressSet.has(address)}
                  onToggle={(next) => {
                    handleToggle(group, next);
                  }}
                  src={getAvatar(group)}
                />
              );
            })}
          </ul>
        )}
      </div>
    </Modal>
  );
};

export default HomePinnedGroupsModal;
