import { UserPlusIcon } from "@heroicons/react/24/outline";
import { useCallback, useEffect } from "react";
import DiscoverMembersList from "@/components/Shared/Account/DiscoverMembersList";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { useLocale } from "@/hooks/useLocale";
import { pageGuestInviteStore } from "@/store/non-persisted/guest/usePageGuestInviteStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

/**
 * Who to follow, readable without an account.
 *
 * The list is public content and the best argument for joining, so a visitor
 * sees the same suggestions a member does; tapping Follow asks for the account
 * they would need anyway, with that follow already queued. The wall this page
 * used to show replaced the list with an invitation to see it.
 */
const Connect = () => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();

  // Follow is the invite here: the modal it opens carries the reason, so the
  // rail card and the bottom bar step back instead of asking a second time.
  useEffect(() => {
    if (currentAccount) {
      return;
    }

    pageGuestInviteStore.getState().claimInvite();

    return () => {
      pageGuestInviteStore.getState().releaseInvite();
    };
  }, [currentAccount]);

  const handleConnectTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  return (
    <PageLayoutFeed hideSearch noFollow noIndex title={t("navbar.connect")}>
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton />}
        onTitleClick={handleConnectTitleClick}
        title={t("navbar.connect")}
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
      />
      {currentAccount ? null : (
        <div className="border-border-subtle border-b px-5 py-4">
          <p className="flex items-start gap-2 text-pretty text-sm text-text-secondary leading-relaxed">
            <UserPlusIcon
              aria-hidden
              className="mt-0.5 size-icon-sm shrink-0"
            />
            {t("guest.connectPrompt")}
          </p>
        </div>
      )}
      <DiscoverMembersList
        showIntro={Boolean(currentAccount)}
        showPinnedAccounts
      />
    </PageLayoutFeed>
  );
};

export default Connect;
