import { lazy, Suspense, startTransition, useCallback } from "react";
import { useSearchParams } from "react-router";
import BackButton from "@/components/Shared/BackButton";
import PopularCommunitiesList from "@/components/Shared/Group/PopularCommunitiesList";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import TabsFeedHeader from "@/components/Shared/UI/TabsFeedHeader";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { GroupsFeedType } from "@/data/enums";
import { hapticSelection } from "@/helpers/haptics";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import useIsMobileViewport from "@/hooks/useIsMobileViewport";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const List = lazy(() => import("@/components/Groups/List"));
const CreateGroup = lazy(
  () => import("@/components/Groups/Sidebar/Create/CreateGroup")
);
const ALL_TAB = "all";

const Community = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const [params, setParams] = useSearchParams();
  const isMobileViewport = useIsMobileViewport();
  const active =
    currentAccount && ["joined", "managed"].includes(params.get("tab") ?? "")
      ? params.get("tab")
      : null;
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();

  const handleTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  const handleTabChange = useCallback(
    (type: string) => {
      hapticSelection();

      if (type === (active ?? ALL_TAB)) {
        scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
        return;
      }

      startTransition(() => {
        setParams(type === ALL_TAB ? {} : { tab: type });
      });
    },
    [active, mainColumnScrollRef, setParams]
  );

  return (
    <PageLayoutFeed
      description="Browse Hey communities for crypto, science, art, food, travel, music, and more."
      title={t("sidebar.popularCommunities.title")}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        onTitleClick={handleTitleClick}
        title={t("sidebar.popularCommunities.title")}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
        trailing={
          currentAccount ? (
            <TabsFeedHeader
              active={active ?? ALL_TAB}
              ariaLabel={t("navbar.groups")}
              className="mb-0 min-h-11 w-full min-w-0 border-0 [&_[role=tab][aria-selected=true]]:font-bold [&_[role=tab][aria-selected=true]]:text-text-primary [&_[role=tab]]:min-h-11"
              disableUnderlineLayoutAnimation={isMobileViewport}
              layoutId="community_tab"
              setActive={handleTabChange}
              size="sm"
              stableTabMetrics
              tabs={[
                {
                  name: t("sidebar.popularCommunities.title"),
                  shortName: t("groups.feed.popularShort"),
                  type: ALL_TAB
                },
                {
                  name: t("groups.feed.yours"),
                  shortName: t("groups.feed.yoursShort"),
                  type: "joined"
                },
                {
                  name: t("groups.feed.managed"),
                  shortName: t("groups.feed.managedShort"),
                  type: "managed"
                }
              ]}
            />
          ) : undefined
        }
      />
      {active ? (
        <Suspense
          fallback={
            <div
              aria-busy="true"
              className="h-32 animate-pulse bg-surface-inset"
            />
          }
        >
          <div className="space-y-6 p-4 sm:p-5">
            {active === "managed" ? <CreateGroup /> : null}
            <List
              feedType={
                active === "managed"
                  ? GroupsFeedType.Managed
                  : GroupsFeedType.Member
              }
              key={active}
            />
          </div>
        </Suspense>
      ) : (
        <PopularCommunitiesList />
      )}
    </PageLayoutFeed>
  );
};

export default Community;
