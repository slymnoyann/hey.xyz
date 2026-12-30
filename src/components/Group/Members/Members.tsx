import {
  MagnifyingGlassIcon,
  UsersIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import { motion } from "motion/react";
import { useCallback, useMemo, useState } from "react";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import ListLoadMoreFooter from "@/components/Shared/ListLoadMoreFooter";
import AccountListShimmer from "@/components/Shared/Shimmer/AccountListShimmer";
import EmptyState from "@/components/Shared/UI/EmptyState";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import Input from "@/components/Shared/UI/Input";
import cn from "@/helpers/cn";
import { useDebounce } from "@/hooks/browserHooks";
import { useLocale } from "@/hooks/useLocale";
import {
  type GroupFragment,
  type GroupMembersRequest,
  PageSize,
  useAdminsForQuery,
  useGroupMembersQuery
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { accountsList } from "@/variants";
import AdminActions from "./Actions";

const SEARCH_DEBOUNCE_MS = 200;

interface MembersProps {
  group: GroupFragment;
  /** Modal keeps an inner scrollport; page uses the main column scroll. */
  layout?: "modal" | "page";
}

const Members = ({ group, layout = "modal" }: MembersProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const [searchText, setSearchText] = useState("");
  const debouncedQuery = useDebounce(searchText.trim(), SEARCH_DEBOUNCE_MS);
  const isSearching = debouncedQuery.length > 0;

  const request = useMemo((): GroupMembersRequest => {
    const nextRequest: GroupMembersRequest = {
      group: group.address,
      pageSize: PageSize.Fifty
    };

    if (!isSearching) {
      return nextRequest;
    }

    return {
      ...nextRequest,
      filter: { searchBy: { localNameQuery: debouncedQuery } }
    };
  }, [debouncedQuery, group.address, isSearching]);

  const { data, error, fetchMore, loading } = useGroupMembersQuery({
    skip: !group.address,
    variables: { request }
  });

  const { data: admins } = useAdminsForQuery({
    skip: !currentAccount?.address || !group.address,
    variables: {
      request: {
        address: group.address,
        pageSize: PageSize.Fifty
      }
    }
  });

  const adminAccounts = admins?.adminsFor.items.map(
    (item) => item.account.address
  );
  const groupMembers = data?.groupMembers.items;
  const pageInfo = data?.groupMembers.pageInfo;
  const hasMore = pageInfo?.next;

  const handleEndReached = useCallback(async () => {
    if (hasMore) {
      await fetchMore({
        variables: { request: { ...request, cursor: pageInfo?.next } }
      });
    }
  }, [fetchMore, hasMore, pageInfo?.next, request]);

  const handleClearSearch = () => {
    setSearchText("");
  };

  const renderBody = () => {
    if (loading) {
      return <AccountListShimmer />;
    }

    if (error) {
      return (
        <ErrorMessage
          className="m-5"
          error={error}
          title={t("group.members.failedToLoad")}
        />
      );
    }

    if (!groupMembers?.length) {
      return (
        <EmptyState
          hideCard
          icon={<UsersIcon className="size-icon-3xl" />}
          message={
            isSearching
              ? t("group.members.searchEmpty")
              : t("group.members.empty")
          }
        />
      );
    }

    return (
      <>
        {groupMembers.map((member, index) => (
          <motion.div
            animate="visible"
            className={cn(
              "divider p-5",
              index === groupMembers.length - 1 && "border-b-0"
            )}
            initial="hidden"
            key={member.account.address}
            variants={accountsList}
          >
            <SingleAccount
              account={member.account}
              action={
                <AdminActions
                  account={member.account}
                  admins={adminAccounts}
                  group={group}
                />
              }
              hideFollowButton={
                currentAccount?.address === member.account.address
              }
              hideUnfollowButton={
                currentAccount?.address === member.account.address
              }
              showBio
              showUserPreview={false}
            />
          </motion.div>
        ))}
        <ListLoadMoreFooter
          compact
          hasMore={Boolean(hasMore)}
          onLoadMore={handleEndReached}
        />
      </>
    );
  };

  return (
    <div>
      <div className="border-border-default border-b p-3">
        <Input
          aria-label={t("group.members.searchPlaceholder")}
          className="rounded-control px-3 py-2"
          iconLeft={<MagnifyingGlassIcon aria-hidden />}
          iconRight={
            searchText ? (
              <button
                aria-label={t("common.accessibility.clearSearch")}
                className="relative inline-flex items-center justify-center before:absolute before:-inset-3 before:content-['']"
                onClick={handleClearSearch}
                type="button"
              >
                <XMarkIcon
                  aria-hidden
                  className="size-icon-lg cursor-pointer"
                />
              </button>
            ) : undefined
          }
          onChange={(event) => setSearchText(event.target.value)}
          placeholder={t("group.members.searchPlaceholder")}
          type="search"
          value={searchText}
        />
      </div>
      <div
        className={
          layout === "page" ? "min-h-0 w-full" : "max-h-[80vh] overflow-y-auto"
        }
      >
        {renderBody()}
      </div>
    </div>
  );
};

export default Members;
