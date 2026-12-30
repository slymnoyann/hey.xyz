import { useMemo } from "react";
import { CONTEXT_ROW_ICON_CLASS } from "@/components/Post/Type/contextRowStyles";
import Accounts from "@/components/Shared/Account/Accounts";
import { RepostIcon } from "@/components/Shared/Icons/RepostIcon";
import { useLocale } from "@/hooks/useLocale";
import type { RepostFragment } from "@/indexer/generated";

interface RepostedProps {
  reposts: RepostFragment[];
}

const Reposted = ({ reposts }: RepostedProps) => {
  const { t } = useLocale();
  const accounts = useMemo(
    () =>
      reposts
        .map((repost) => repost.author)
        .filter(
          (account, index, self) =>
            index === self.findIndex((t) => t.address === account.address)
        ),
    [reposts]
  );

  return (
    <>
      <RepostIcon className={CONTEXT_ROW_ICON_CLASS} />
      <Accounts accounts={accounts} context={t("post.feed.reposted")} />
    </>
  );
};

export default Reposted;
