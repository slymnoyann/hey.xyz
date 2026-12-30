import { memo } from "react";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import Slug from "@/components/Shared/Slug";
import { AvatarImage } from "@/components/Shared/UI/Image";
import getAccount from "@/helpers//getAccount";
import getAvatar from "@/helpers//getAvatar";
import cn from "@/helpers/cn";
import formatRelativeOrAbsolute from "@/helpers/datetime/formatRelativeOrAbsolute";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";
import AccountLink from "./AccountLink";

interface SmallSingleAccountProps {
  hideSlug?: boolean;
  linkToAccount?: boolean;
  account: AccountFragment;
  largeAvatar?: boolean;
  smallAvatar?: boolean;
  stackSlug?: boolean;
  timestamp?: Date;
}

const SmallSingleAccount = ({
  hideSlug = false,
  linkToAccount = false,
  account,
  largeAvatar = false,
  smallAvatar = false,
  stackSlug = false,
  timestamp
}: SmallSingleAccountProps) => {
  const { locale } = useLocale();
  const avatarSize = largeAvatar ? 40 : smallAvatar ? 16 : 24;

  const UserAvatar = () => (
    <AvatarImage
      alt=""
      className={cn(
        largeAvatar ? "size-10" : smallAvatar ? "size-4" : "size-6",
        "rounded-avatar border border-border-default bg-surface-inset"
      )}
      height={avatarSize}
      loading="lazy"
      src={getAvatar(account)}
      width={avatarSize}
    />
  );

  const UserName = () => {
    if (stackSlug) {
      return (
        <div className="flex min-w-0 flex-col">
          <AccountNameWithPremiumBadge
            address={account.address}
            className="text-sm sm:text-base"
            name={getAccount(account).name}
          />
          {hideSlug ? null : (
            <Slug
              className="block truncate text-sm"
              prefix="@"
              slug={getAccount(account).username}
            />
          )}
        </div>
      );
    }

    return (
      <div className="flex max-w-full flex-wrap items-center">
        <div
          className={cn(
            !hideSlug && "max-w-[75%]",
            "descender-safe mr-1 inline-flex min-w-0 truncate"
          )}
        >
          <AccountNameWithPremiumBadge
            address={account.address}
            className="text-sm sm:text-base"
            name={getAccount(account).name}
          />
        </div>
        {!hideSlug && (
          <Slug
            className="text-sm"
            prefix="@"
            slug={getAccount(account).username}
          />
        )}
        {timestamp && (
          <span className="text-text-secondary">
            <span className="mx-1.5">·</span>
            <span className="text-xs">
              {formatRelativeOrAbsolute(timestamp, locale)}
            </span>
          </span>
        )}
      </div>
    );
  };

  const AccountInfo = () => (
    <div className="flex items-center space-x-2">
      <UserAvatar />
      <UserName />
    </div>
  );

  return linkToAccount ? (
    <AccountLink account={account}>
      <AccountInfo />
    </AccountLink>
  ) : (
    <AccountInfo />
  );
};

export default memo(SmallSingleAccount);
