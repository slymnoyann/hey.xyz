import { Fragment, useMemo } from "react";
import Accounts from "@/components/Shared/Account/Accounts";
import { RepostIcon } from "@/components/Shared/Icons/RepostIcon";
import { useLocale } from "@/hooks/useLocale";
import type { TimelineItemFragment } from "@/indexer/generated";

interface CombinedProps {
  timelineItem: TimelineItemFragment;
}

const Combined = ({ timelineItem }: CombinedProps) => {
  const { t } = useLocale();
  const { reposts } = timelineItem;

  const repostsLength = reposts.length;

  const accounts = useMemo(
    () =>
      reposts
        .map((event) => event.author)
        .filter(
          (account, index, self) =>
            index === self.findIndex((t) => t.address === account.address)
        ),
    [reposts]
  );

  const actionArray = [];
  if (repostsLength) {
    actionArray.push(t("post.feed.reposted"));
  }

  return (
    <div className="flex flex-wrap items-center space-x-1 pb-4 text-sm text-text-secondary leading-relaxed">
      <RepostIcon className="size-icon-sm" />
      <Accounts accounts={accounts} />
      <div className="flex items-center space-x-1">
        {actionArray.map((action, index) => (
          <Fragment key={action}>
            <span>{action}</span>
            {index < actionArray.length - 2 && <span>, </span>}
            {index === actionArray.length - 2 && (
              <span>{t("common.conjunction.and")}</span>
            )}
          </Fragment>
        ))}
      </div>
    </div>
  );
};

export default Combined;
