import { memo, useId } from "react";
import {
  SEARCH_ROW_BODY_CLASS,
  SEARCH_ROW_CLASS,
  SEARCH_ROW_HEAD_CLASS,
  SEARCH_ROW_META_CLASS,
  SEARCH_ROW_NAME_CLASS,
  SEARCH_ROW_TARGET_CLASS,
  SEARCH_ROW_TEXT_CLASS
} from "@/components/Search/searchRow";
import AccountLink from "@/components/Shared/Account/AccountLink";
import AccountNameWithPremiumBadge from "@/components/Shared/Account/AccountNameWithPremiumBadge";
import AccountRow from "@/components/Shared/Account/AccountRow";
import cn from "@/helpers/cn";
import getAccount from "@/helpers/getAccount";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";

interface SearchAccountRowProps {
  account: AccountFragment;
  className?: string;
  /** Two lines of what they say about themselves. */
  hasBio?: boolean;
  onOpen?: (account: AccountFragment) => void;
}

/** One person: who, whether they follow the reader, and what they are about. */
const SearchAccountRow = ({
  account,
  className,
  hasBio = false,
  onOpen
}: SearchAccountRowProps) => {
  const { t } = useLocale();
  const nameId = useId();
  const { name, username } = getAccount(account);

  return (
    <li className={cn(SEARCH_ROW_CLASS, className)}>
      <AccountLink
        account={account}
        aria-labelledby={nameId}
        className={SEARCH_ROW_TARGET_CLASS}
        data-row-target=""
        draggable={false}
        onClick={() => {
          hapticSelection();
          onOpen?.(account);
        }}
      >
        {null}
      </AccountLink>
      <AccountRow.Root
        account={account}
        className={cn("flex-row", SEARCH_ROW_BODY_CLASS)}
      >
        <AccountRow.Avatar />
        <div className="min-w-0 flex-1">
          <div className={SEARCH_ROW_HEAD_CLASS}>
            <div className="min-w-0 flex-1" id={nameId}>
              <AccountNameWithPremiumBadge
                address={account.address}
                className={cn(SEARCH_ROW_NAME_CLASS, "flex")}
                name={name}
                nameOverflow="fade"
              />
              <span className="flex min-w-0 items-center gap-1.5">
                <span className={SEARCH_ROW_META_CLASS} translate="no">
                  @{username}
                </span>
                {account.operations?.isFollowingMe ? (
                  <span className="shrink-0 rounded-full bg-surface-inset px-2 py-0.5 text-text-secondary text-xs leading-tight">
                    {t("account.followsYou")}
                  </span>
                ) : null}
              </span>
            </div>
            <AccountRow.FollowActions hideWhenSelf />
          </div>
          {hasBio ? (
            <AccountRow.Bio className={SEARCH_ROW_TEXT_CLASS} isPlain />
          ) : null}
        </div>
      </AccountRow.Root>
    </li>
  );
};

export default memo(SearchAccountRow);
