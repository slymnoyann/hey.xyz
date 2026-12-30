import type { ReactNode } from "react";
import { memo } from "react";
import AccountLink from "@/components/Shared/Account/AccountLink";
import getAccount from "@/helpers//getAccount";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import type { AccountLike } from "@/types/lensFragments";
import Slug from "./Slug";

interface FallbackAccountNameProps {
  className?: string;
  account?: AccountLike;
  separator?: ReactNode;
}

const FallbackAccountName = ({
  className = "",
  account,
  separator = ""
}: FallbackAccountNameProps) => {
  const { t } = useLocale();

  if (!account) {
    return null;
  }

  const { name, username } = getAccount(account);
  const accountName = account?.metadata?.name || <Slug slug={username} />;

  return (
    <>
      <AccountLink
        account={account}
        aria-label={formatTranslation(t("account.accountOfAria"), {
          name: name || username
        })}
        className={cn(
          "max-w-sm truncate outline-hidden hover:underline focus-visible:underline",
          className
        )}
      >
        <b className="whitespace-nowrap">{accountName}</b>
      </AccountLink>
      {separator && <span>{separator}</span>}
    </>
  );
};

export default memo(FallbackAccountName);
