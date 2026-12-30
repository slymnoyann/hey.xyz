import { memo } from "react";
import AccountHoverCard from "@/components/Shared/Account/AccountHoverCard";
import AccountLink from "@/components/Shared/Account/AccountLink";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import { AvatarImage } from "@/components/Shared/UI/Image";
import getAccount from "@/helpers//getAccount";
import getAvatar from "@/helpers//getAvatar";
import cn from "@/helpers/cn";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import type { AccountLiteFragment } from "@/indexer/generated";

interface NotificationAccountProps {
  account: AccountLiteFragment;
}

interface NotificationAccountAvatarProps extends NotificationAccountProps {
  /** As large as a post's, or one in the line over a sentence. */
  size: "post" | "row";
}

export const NotificationAccountAvatar = memo(
  ({ account, size }: NotificationAccountAvatarProps) => {
    return (
      <AccountHoverCard
        address={account.address}
        className="flex"
        username={account.username?.localName}
      >
        <AccountLink
          account={account}
          aria-hidden
          className={cn(
            "relative flex overflow-hidden rounded-avatar bg-surface-inset outline-none transition-opacity duration-150 ease-standard hover:opacity-90",
            "after:pointer-events-none after:absolute after:inset-0 after:rounded-avatar after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] dark:after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]",
            size === "post" ? "size-9 md:size-11" : "size-8"
          )}
          onClick={stopEventPropagation}
          // The name in the sentence is the link that is read out and that a
          // keyboard meets, as in the feed.
          tabIndex={-1}
        >
          <AvatarImage
            alt=""
            className="size-full object-cover"
            height={size === "post" ? 44 : 32}
            src={getAvatar(account)}
            width={size === "post" ? 44 : 32}
          />
        </AccountLink>
      </AccountHoverCard>
    );
  }
);

export const NotificationAccountName = memo(
  ({ account }: NotificationAccountProps) => {
    return (
      <AccountHoverCard
        address={account.address}
        className="inline-flex min-w-0 max-w-full"
        username={account.username?.localName}
      >
        <AccountLink
          account={account}
          className="inline-flex max-w-full whitespace-nowrap align-baseline text-text-primary outline-hidden hover:underline focus-visible:underline"
          onClick={stopEventPropagation}
          translate="no"
        >
          <AccountNameWithPremiumBadge
            address={account.address}
            name={getAccount(account).name}
          />
        </AccountLink>
      </AccountHoverCard>
    );
  }
);
