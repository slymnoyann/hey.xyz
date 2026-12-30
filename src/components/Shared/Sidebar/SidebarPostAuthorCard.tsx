import { memo } from "react";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import cn from "@/helpers/cn";
import { SIDEBAR_CARD_TITLE_CLASS } from "@/helpers/designSystem";
import { SURFACE_CARD_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { AccountLike } from "@/types/lensFragments";
import { PostAuthorBioBars } from "./SidebarPostAuthorCardSkeleton";

interface SidebarPostAuthorCardProps {
  account: AccountLike;
  /** The whole post is on its way; a feed's copy of it has no bio. */
  isPostLoading?: boolean;
}

/**
 * Who wrote the post being read, with their bio and a follow button: the
 * natural next step after a good post. Uses the author already on the post.
 */
const SidebarPostAuthorCard = ({
  account,
  isPostLoading = false
}: SidebarPostAuthorCardProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();

  if (
    currentAccount?.address &&
    currentAccount.address.toLowerCase() === account.address.toLowerCase()
  ) {
    return null;
  }

  return (
    <section
      aria-label={t("sidebar.postAuthor.title")}
      className={cn(SURFACE_CARD_CLASS, "overflow-hidden px-4 py-3")}
    >
      <h2 className={cn(SIDEBAR_CARD_TITLE_CLASS, "pb-2")}>
        {t("sidebar.postAuthor.title")}
      </h2>
      <SingleAccount
        account={account}
        compactAvatar
        compactFollowButton
        hideFollowsYouBadge
        hideUnfollowButton
        showBio
      />
      {isPostLoading && account.metadata && !("bio" in account.metadata) ? (
        <PostAuthorBioBars />
      ) : null}
    </section>
  );
};

export default memo(SidebarPostAuthorCard);
