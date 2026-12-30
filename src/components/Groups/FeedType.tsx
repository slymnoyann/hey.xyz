import { type Dispatch, type SetStateAction, startTransition } from "react";
import TabsFeedHeader from "@/components/Shared/UI/TabsFeedHeader";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { GroupsFeedType } from "@/data/enums";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import useIsMobileViewport from "@/hooks/useIsMobileViewport";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";

interface FeedTypeProps {
  feedType: GroupsFeedType;
  setFeedType: Dispatch<SetStateAction<GroupsFeedType>>;
  className?: string;
}

const FeedType = ({ feedType, setFeedType, className }: FeedTypeProps) => {
  const { t } = useLocale();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const isMobileViewport = useIsMobileViewport();

  const tabs: { nameKey: TranslationKey; type: GroupsFeedType }[] = [
    { nameKey: "groups.feed.managed", type: GroupsFeedType.Managed },
    { nameKey: "groups.feed.yours", type: GroupsFeedType.Member }
  ];

  return (
    <TabsFeedHeader
      active={feedType}
      ariaLabel={t("navbar.groups")}
      className={cn(
        "mb-0 min-h-11 w-full min-w-0 border-0",
        "[&_[role=tab]]:min-h-11",
        "[&_[role=tab][aria-selected=true]]:font-bold",
        "[&_[role=tab][aria-selected=true]]:text-text-primary",
        "duration-150 ease-standard hover:text-text-primary [&_[role=tab]:not([aria-selected=true])]:transition-colors",
        className
      )}
      disableUnderlineLayoutAnimation={isMobileViewport}
      layoutId="groups_tab"
      setActive={(type) => {
        const nextType = type as GroupsFeedType;
        hapticSelection();

        if (nextType === feedType) {
          scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
          return;
        }

        startTransition(() => {
          setFeedType(nextType);
        });
      }}
      size="sm"
      stableTabMetrics
      tabs={tabs.map((tab) => ({ name: t(tab.nameKey), type: tab.type }))}
    />
  );
};

export default FeedType;
