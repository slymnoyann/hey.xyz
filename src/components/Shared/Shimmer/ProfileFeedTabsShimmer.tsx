import { MagnifyingGlassIcon } from "@heroicons/react/24/outline";
import { memo } from "react";
import { PROFILE_TABS_BAR_CLASS } from "@/components/Account/profileLayout";
import { AccountFeedType } from "@/data/enums";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";

const TABS: { nameKey: TranslationKey; type: AccountFeedType }[] = [
  { nameKey: "account.feed.feed", type: AccountFeedType.Feed },
  { nameKey: "account.feed.replies", type: AccountFeedType.Replies },
  { nameKey: "account.feed.media", type: AccountFeedType.Media }
];

interface ProfileFeedTabsShimmerProps {
  active?: AccountFeedType;
}

/**
 * `FeedType` before its code has arrived. The names are known, so they are
 * there from the first frame, in the bar's own measures (`Tabs`, stretched),
 * and nothing changes when the working bar takes over.
 */
const ProfileFeedTabsShimmer = ({
  active = AccountFeedType.Feed
}: ProfileFeedTabsShimmerProps) => {
  const { t } = useLocale();

  return (
    <div aria-hidden className={PROFILE_TABS_BAR_CLASS}>
      <div className="flex min-h-11 items-center gap-2">
        <div className="grid min-h-11 min-w-0 flex-1 grid-cols-3">
          {TABS.map(({ nameKey, type }) => (
            <div
              className={cn(
                "flex min-h-11 min-w-0 items-center justify-center overflow-x-clip px-1 text-base leading-tight",
                type === active
                  ? "font-bold text-text-primary"
                  : "font-medium text-text-secondary"
              )}
              key={type}
            >
              <span className="relative flex h-full min-w-0 items-center">
                <span className="min-w-0 truncate">{t(nameKey)}</span>
                {type === active ? (
                  <span className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-brand-600 dark:bg-brand-500" />
                ) : null}
              </span>
            </div>
          ))}
        </div>
        <div className="mx-0.5 h-5 w-px shrink-0 bg-border-default" />
        <div className="flex size-8 shrink-0 items-center justify-center text-text-secondary">
          <MagnifyingGlassIcon className="size-icon-sm" />
        </div>
      </div>
    </div>
  );
};

export default memo(ProfileFeedTabsShimmer);
