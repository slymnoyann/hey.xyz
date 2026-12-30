import { UserGroupIcon } from "@heroicons/react/24/outline";
import { useCallback, useState } from "react";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import CreateGroup from "@/components/Groups/Sidebar/Create/CreateGroup";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { GroupsFeedType } from "@/data/enums";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import FeedType from "./FeedType";
import List from "./List";

const Groups = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const [feedType, setFeedType] = useState<GroupsFeedType>(
    GroupsFeedType.Managed
  );

  const handleGroupsTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  if (!currentAccount) {
    return (
      <NotLoggedIn
        icon={<UserGroupIcon aria-hidden className="size-icon-xl" />}
        pageTitleKey="navbar.groups"
        pointsKey="guest.walls.groups.points"
        titleKey="guest.walls.groups.title"
      />
    );
  }

  return (
    <PageLayoutFeed noIndex title={t("navbar.groups")}>
      <MobileScrollLinkedPageHeader
        flatTop
        hideDivider
        icon={<BackButton path="/" />}
        onTitleClick={handleGroupsTitleClick}
        resetKey={feedType}
        title={t("navbar.groups")}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
        trailing={<FeedType feedType={feedType} setFeedType={setFeedType} />}
      />
      <div className={PROFILE_SHELL_CLASS}>
        <div className="space-y-6 p-4 sm:p-5">
          <CreateGroup />
          <List feedType={feedType} />
        </div>
      </div>
    </PageLayoutFeed>
  );
};

export default Groups;
