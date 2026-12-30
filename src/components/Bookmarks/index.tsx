import { BookmarkIcon } from "@heroicons/react/24/outline";
import { useCallback } from "react";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import NotLoggedIn from "@/components/Shared/NotLoggedIn";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import BookmarksFeed from "./BookmarksFeed";

const Bookmarks = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();

  const handleBookmarksTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  if (!currentAccount) {
    return (
      <NotLoggedIn
        icon={<BookmarkIcon aria-hidden className="size-icon-xl" />}
        pageTitleKey="navbar.bookmarks"
        pointsKey="guest.walls.bookmarks.points"
        titleKey="guest.walls.bookmarks.title"
      />
    );
  }

  return (
    <PageLayoutFeed noIndex title={t("navbar.bookmarks")}>
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        onTitleClick={handleBookmarksTitleClick}
        title={t("navbar.bookmarks")}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
      />
      <div className={PROFILE_SHELL_CLASS}>
        <BookmarksFeed />
      </div>
    </PageLayoutFeed>
  );
};

export default Bookmarks;
