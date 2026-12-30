import {
  ChatBubbleBottomCenterTextIcon,
  MagnifyingGlassIcon,
  UserGroupIcon,
  UsersIcon
} from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import { SearchTabFocus } from "@/components/Search/FeedType";
import Button from "@/components/Shared/UI/Button";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";

const OTHER_TABS: {
  icon: typeof UsersIcon;
  nameKey: TranslationKey;
  type: SearchTabFocus;
}[] = [
  {
    icon: UsersIcon,
    nameKey: "search.accounts",
    type: SearchTabFocus.Accounts
  },
  {
    icon: ChatBubbleBottomCenterTextIcon,
    nameKey: "search.posts",
    type: SearchTabFocus.Posts
  },
  {
    icon: UserGroupIcon,
    nameKey: "search.groups",
    type: SearchTabFocus.Groups
  }
];

interface SearchNothingFoundProps {
  feedType: SearchTabFocus;
  /** Without it there is nowhere else to look, as on a topic's page. */
  onTabChange?: (type: SearchTabFocus) => void;
  message: ReactNode;
}

/** Nothing here, but perhaps next door: the same words in the other lists. */
const SearchNothingFound = ({
  feedType,
  message,
  onTabChange
}: SearchNothingFoundProps) => {
  const { t } = useLocale();

  return (
    <div className="motion-fade-in flex flex-col items-center px-6 py-12 text-center">
      <span
        aria-hidden
        className="flex size-14 items-center justify-center rounded-full bg-surface-inset text-text-secondary"
      >
        <MagnifyingGlassIcon className="size-icon-xl" />
      </span>
      <p className="wrap-anywhere mt-4 max-w-sm text-pretty text-base text-text-primary leading-snug">
        {message}
      </p>
      {onTabChange ? (
        <>
          <p className="mt-1 text-sm text-text-secondary leading-snug">
            {t("search.lookElsewhere")}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {OTHER_TABS.filter(({ type }) => type !== feedType).map(
              ({ icon: Icon, nameKey, type }) => (
                <Button
                  icon={<Icon aria-hidden className="size-icon-sm" />}
                  key={type}
                  onClick={() => onTabChange(type)}
                  outline
                >
                  {t(nameKey)}
                </Button>
              )
            )}
          </div>
        </>
      ) : null}
    </div>
  );
};

export default SearchNothingFound;
