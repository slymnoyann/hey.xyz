import { CONTEXT_ROW_ICON_CLASS } from "@/components/Post/Type/contextRowStyles";
import Accounts from "@/components/Shared/Account/Accounts";
import { RepostIcon } from "@/components/Shared/Icons/RepostIcon";
import { useLocale } from "@/hooks/useLocale";
import type { AccountFragment } from "@/indexer/generated";

interface RepostedProps {
  account: AccountFragment;
}

const Reposted = ({ account }: RepostedProps) => {
  const { t } = useLocale();

  return (
    <>
      <RepostIcon className={CONTEXT_ROW_ICON_CLASS} />
      <Accounts accounts={[account]} context={t("post.feed.reposted")} />
    </>
  );
};

export default Reposted;
