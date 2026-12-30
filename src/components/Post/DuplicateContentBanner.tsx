import { DocumentDuplicateIcon } from "@heroicons/react/24/outline";
import { Fragment, memo, useMemo, useState } from "react";
import DeferredPremiumBadge from "@/components/Premium/DeferredPremiumBadge";
import AccountLink from "@/components/Shared/Account/AccountLink";
import getAccount from "@/helpers/getAccount";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment, AnyPostFragment } from "@/indexer/generated";

interface DuplicateContentBannerProps {
  posts: AnyPostFragment[];
}

const dedupeAuthors = (posts: AnyPostFragment[]): AccountFragment[] => {
  const seen = new Set<string>();
  const accounts: AccountFragment[] = [];

  for (const post of posts) {
    const address = post.author.address;
    if (seen.has(address)) {
      continue;
    }
    seen.add(address);
    accounts.push(post.author);
  }

  return accounts;
};

const DuplicateAuthorLink = ({ account }: { account: AccountFragment }) => (
  <AccountLink
    account={account}
    className="inline-flex items-end gap-x-0.5 font-semibold text-text-primary hover:underline"
  >
    {getAccount(account).username}
    <DeferredPremiumBadge address={account.address} size="sm" />
  </AccountLink>
);

const DuplicateContentBanner = ({ posts }: DuplicateContentBannerProps) => {
  const { t } = useLocale();
  const [isExpanded, setIsExpanded] = useState(false);
  const accounts = useMemo(() => dedupeAuthors(posts), [posts]);

  if (accounts.length < 2) {
    return null;
  }

  const visibleLimit = 2;
  const hiddenCount = Math.max(accounts.length - visibleLimit, 0);
  const hasHiddenAccounts = hiddenCount > 0;
  const visibleAccounts =
    isExpanded || !hasHiddenAccounts
      ? accounts
      : accounts.slice(0, visibleLimit);
  const andSep = ` ${t("common.conjunction.and")} `;

  const handleToggleExpanded = () => {
    setIsExpanded((current) => !current);
  };

  return (
    <div className="mb-2 flex flex-wrap items-center gap-x-1 gap-y-1 text-text-secondary text-xs leading-snug">
      <DocumentDuplicateIcon aria-hidden className="size-icon-xs shrink-0" />
      <span className="inline-flex flex-wrap items-center gap-x-1">
        {visibleAccounts.map((account, index) => (
          <Fragment key={account.address}>
            {index > 0 ? (
              <span>
                {index === visibleAccounts.length - 1 ? andSep : ", "}
              </span>
            ) : null}
            <DuplicateAuthorLink account={account} />
          </Fragment>
        ))}
        <span> {t("home.feed.duplicateContentShared")}</span>
      </span>
      {hasHiddenAccounts ? (
        <button
          aria-expanded={isExpanded}
          aria-label={t("home.feed.duplicateContentExpandAria")}
          className="font-medium text-brand-text hover:underline"
          onClick={handleToggleExpanded}
          type="button"
        >
          {isExpanded
            ? t("home.feed.duplicateContentShowLess")
            : t("home.feed.duplicateContentShowMore").replace(
                "{count}",
                String(hiddenCount)
              )}
        </button>
      ) : null}
    </div>
  );
};

export default memo(DuplicateContentBanner);
