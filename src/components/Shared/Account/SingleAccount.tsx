import { memo, type ReactNode } from "react";
import AccountRow from "@/components/Shared/Account/AccountRow";
import type { AccountLike } from "@/types/lensFragments";

interface SingleAccountProps {
  action?: ReactNode;
  /** Compact 36px avatar + tighter gap for narrow right-rail cards (280px). */
  compactAvatar?: boolean;
  /** Narrow cards (sidebar): a smaller follow button leaves the name room. */
  compactFollowButton?: boolean;
  hideFollowButton?: boolean;
  hideFollowsYouBadge?: boolean;
  hideUnfollowButton?: boolean;
  isBig?: boolean;
  linkToAccount?: boolean;
  account: AccountLike;
  showBio?: boolean;
  showUserPreview?: boolean;
}

const SingleAccount = ({
  action,
  compactAvatar = false,
  compactFollowButton = false,
  hideFollowButton = false,
  hideFollowsYouBadge = false,
  hideUnfollowButton = false,
  isBig = false,
  linkToAccount = true,
  account,
  showBio = false,
  showUserPreview = true
}: SingleAccountProps) => (
  <AccountRow.Root account={account} linkToAccount={linkToAccount}>
    <AccountRow.Row>
      <AccountRow.Identity
        avatarSize={isBig ? "lg" : compactAvatar ? "compact" : "md"}
        hideFollowsYouBadge={hideFollowsYouBadge}
        preview={showUserPreview}
      />
      <AccountRow.Actions>
        <AccountRow.FollowActions
          compact={compactFollowButton}
          hideFollowButton={hideFollowButton}
          hideUnfollowButton={hideUnfollowButton}
        />
        {action}
      </AccountRow.Actions>
    </AccountRow.Row>
    {showBio ? <AccountRow.Bio size={isBig ? "lg" : "md"} /> : null}
  </AccountRow.Root>
);

export default memo(SingleAccount);
