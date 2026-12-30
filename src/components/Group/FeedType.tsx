import type { Dispatch, SetStateAction } from "react";
import Tabs from "@/components/Shared/UI/Tabs";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { GroupProfileFeedType } from "@/data/enums";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { runStickyTabReTap } from "@/helpers/runStickyTabReTap";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { SURFACE_STICKY_SOLID_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";

interface FeedTypeProps {
  feedType: GroupProfileFeedType;
  setFeedType: Dispatch<SetStateAction<GroupProfileFeedType>>;
}

const TAB_DEFINITIONS: {
  nameKey: TranslationKey;
  type: GroupProfileFeedType;
}[] = [
  { nameKey: "account.feed.feed", type: GroupProfileFeedType.Feed },
  { nameKey: "account.feed.replies", type: GroupProfileFeedType.Replies },
  { nameKey: "account.feed.media", type: GroupProfileFeedType.Media }
];

const FeedType = ({ feedType, setFeedType }: FeedTypeProps) => {
  const { t } = useLocale();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const tabs = TAB_DEFINITIONS.map((tab) => ({
    name: t(tab.nameKey),
    type: tab.type
  }));

  // The underline bar Home and profiles use, so the same three tabs do not
  // change shape between a profile and a community.
  return (
    <div className={cn("px-4 md:px-5", SURFACE_STICKY_SOLID_CLASS)}>
      <Tabs
        active={feedType}
        activeVariant="brand-underline"
        ariaLabel={t("account.feed.feed")}
        layout="stretch"
        layoutId="group_profile_tab"
        setActive={(type) => {
          const nextType = type as GroupProfileFeedType;
          hapticSelection();

          if (nextType === feedType) {
            runStickyTabReTap({
              onScrollToTop: () => {
                scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
              },
              onSoftRefresh: () => {
                scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
              },
              scrollElement: mainColumnScrollRef?.current ?? null
            });
            return;
          }

          setFeedType(nextType);
        }}
        size="base"
        tabs={tabs}
      />
    </div>
  );
};

export default FeedType;
