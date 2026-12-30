import AccountHoverCard from "@/components/Shared/Account/AccountHoverCard";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import Slug from "@/components/Shared/Slug";
import getAccount from "@/helpers//getAccount";
import cx from "@/helpers/cx";
import { useLocale } from "@/hooks/useLocale";
import { hasFollowOperations } from "@/types/lensFragments";
import AccountLink from "../AccountLink";
import Avatar from "./Avatar";
import { useAccountRowContext } from "./context";

interface IdentityProps {
  avatarSize?: "compact" | "md" | "lg";
  /**
   * Drops the "Follows you" pill. Only the compact sidebar cards ask for this:
   * at a 280px card the pill competes with the name for the same line and the
   * follow button already carries the decision, so the relationship is noise.
   */
  hideFollowsYouBadge?: boolean;
  hideSlug?: boolean;
  preview?: boolean;
  stacked?: boolean;
}

const IdentityContent = ({
  hideFollowsYouBadge = false,
  hideSlug = false,
  size = "md"
}: {
  hideFollowsYouBadge?: boolean;
  hideSlug?: boolean;
  size?: "compact" | "md" | "lg";
}) => {
  const { t } = useLocale();
  const { account } = useAccountRowContext();
  const followsYou =
    !hideFollowsYouBadge &&
    hasFollowOperations(account) &&
    account.operations?.isFollowingMe;

  if (hideSlug) {
    return (
      <AccountNameWithPremiumBadge
        address={account.address}
        className="text-sm sm:text-base"
        name={getAccount(account).name}
      />
    );
  }

  return (
    <div className="flex min-w-0 flex-1 flex-col" translate="no">
      <div
        className={cx(
          "flex min-w-0 max-w-full items-start gap-x-1.5 leading-tight",
          size === "lg" && "sm:max-w-sm"
        )}
      >
        <AccountNameWithPremiumBadge
          address={account.address}
          className="text-sm sm:text-base"
          name={getAccount(account).name}
          nameOverflow="fade"
        />
      </div>
      {/*
        "Follows you" sits beside the handle, not the name: on a phone row the
        pill and the follow button left the name a few letters ("Benni Day…").
        The handle is the part that can give up width.
      */}
      <div className="flex min-w-0 items-center gap-1.5">
        <Slug
          className="block min-w-0 truncate text-sm"
          prefix="@"
          slug={getAccount(account).username}
        />
        {followsYou ? (
          <span className="inline-flex shrink-0 items-center rounded-full bg-surface-inset px-2 py-0.5 text-text-secondary text-xs leading-tight">
            {t("account.followsYou")}
          </span>
        ) : null}
      </div>
    </div>
  );
};

const Identity = ({
  avatarSize = "md",
  hideFollowsYouBadge = false,
  hideSlug = false,
  preview = true,
  stacked = false
}: IdentityProps) => {
  const { account, linkToAccount } = useAccountRowContext();

  const inner = (
    <div
      className={cx(
        "flex min-w-0 flex-1 items-center",
        avatarSize === "compact" ? "gap-x-2.5" : "gap-x-3"
      )}
    >
      <Avatar size={stacked ? "sm" : avatarSize} />
      <IdentityContent
        hideFollowsYouBadge={hideFollowsYouBadge}
        hideSlug={hideSlug}
        size={avatarSize}
      />
    </div>
  );

  const wrapped = preview ? (
    <AccountHoverCard
      address={account.address}
      className="block min-w-0"
      username={account.username?.localName}
    >
      {inner}
    </AccountHoverCard>
  ) : (
    inner
  );

  if (linkToAccount && account.address) {
    return (
      <AccountLink
        account={account}
        className="block min-w-0 flex-1 overflow-hidden"
      >
        {wrapped}
      </AccountLink>
    );
  }

  return <div className="min-w-0 flex-1 overflow-hidden">{wrapped}</div>;
};

export default Identity;
