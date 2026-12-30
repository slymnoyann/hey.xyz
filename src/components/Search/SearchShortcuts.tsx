import { HashtagIcon, UserGroupIcon } from "@heroicons/react/24/outline";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { SearchTabFocus } from "@/components/Search/FeedType";
import GroupLink from "@/components/Shared/Group/GroupLink";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { StockChangeLabel } from "@/components/Stock/StockChange";
import StockLogo from "@/components/Stock/StockLogo";
import { TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import { GROUP_ICON_SURFACE_CLASS } from "@/helpers/designSystem";
import { resolveSearchTopicToken } from "@/helpers/extractHashtagsFromContent";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { findSearchedStock } from "@/helpers/search/findSearchedStock";
import { buildStockDetailPath } from "@/helpers/tokenizedStocks";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import { useLocale } from "@/hooks/useLocale";
import useSearchedCatalogGroups from "@/hooks/useSearchedCatalogGroups";
import { useTokenizedStockPickerCatalog } from "@/hooks/useTokenizedStock";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";

const CHIP_CLASS = cn(
  // 36px to see, 44px to touch.
  "relative flex h-9 shrink-0 items-center gap-2 rounded-full border border-border-default bg-surface-raised pr-3.5 pl-1.5 text-sm before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']",
  "outline-none transition-[background-color,transform] duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover active:scale-[0.97] motion-reduce:active:scale-100"
);
const PICTURE_CLASS = "size-6 shrink-0 rounded-icon";
const ICON_CLASS =
  "flex size-6 shrink-0 items-center justify-center rounded-full bg-surface-inset text-text-secondary";

const ChipWords = ({
  children,
  kind,
  name
}: {
  children?: ReactNode;
  kind: string;
  name: string;
}) => (
  <span className="flex items-center gap-1.5 whitespace-nowrap">
    <span className="text-text-secondary">{kind}</span>
    <span className="font-semibold text-text-primary">{name}</span>
    {children}
  </span>
);

interface SearchShortcutsProps {
  feedType: SearchTabFocus;
  onOpen: () => void;
  query: string;
  /** The query as a topic, if it is one word. */
  tag: string | null;
}

/**
 * Straight to what the words may well mean: a stock, a community, a topic.
 * Each leads to a page of its own, which no list of results can.
 */
const SearchShortcuts = ({
  feedType,
  onOpen,
  query,
  tag
}: SearchShortcutsProps) => {
  const { locale, t } = useLocale();
  const { data: catalog } = useTokenizedStockPickerCatalog();
  const stock = findSearchedStock(catalog?.tokens ?? [], query);
  // The posts tab shows a stock named by its ticker as a whole card.
  const showsStock =
    stock !== null &&
    !(feedType === SearchTabFocus.Posts && resolveSearchTopicToken(query));
  const { addresses, groups } = useSearchedCatalogGroups(tag ?? query);
  const community = addresses[0];
  const group =
    groups?.find(
      ({ address }) => address.toLowerCase() === community?.toLowerCase()
    ) ?? null;
  // On the communities tab it is the first result anyway.
  const showsCommunity =
    community !== undefined && feedType !== SearchTabFocus.Groups;
  const open = () => {
    hapticSelection();
    onOpen();
  };

  if (!showsStock && !showsCommunity && !tag) {
    return null;
  }

  return (
    <nav
      aria-label={t("search.shortcuts")}
      className="no-scrollbar scroll-fade-x flex gap-2 overflow-x-auto overscroll-x-contain border-border-subtle border-b px-4 py-2.5 sm:px-5"
      data-suppress-home-feed-swipe=""
    >
      {showsStock ? (
        <Link
          className={CHIP_CLASS}
          onClick={open}
          to={buildStockDetailPath(stock.symbol)}
        >
          <StockLogo
            className={cn(PICTURE_CLASS, "ring-1 ring-border-subtle")}
            iconUrl={stock.iconUrl}
            isEager
            name={stock.name}
            pixels={24}
          />
          <ChipWords
            kind={t("search.shortcutStock")}
            name={spokenCompanyName(stock.name)}
          >
            <StockChangeLabel isShort value={stock.change24h ?? null} />
          </ChipWords>
        </Link>
      ) : null}
      {showsCommunity ? (
        <GroupLink
          address={community}
          className={CHIP_CLASS}
          group={group}
          onClick={open}
        >
          {group ? (
            <AvatarImage
              alt=""
              className={cn(
                PICTURE_CLASS,
                GROUP_ICON_SURFACE_CLASS,
                "object-contain"
              )}
              height={24}
              src={getAvatar(group, TRANSFORMS.AVATAR_TINY)}
              width={24}
            />
          ) : (
            <span aria-hidden className={ICON_CLASS}>
              <UserGroupIcon className="size-icon-xs" />
            </span>
          )}
          <ChipWords
            kind={t("search.shortcutCommunity")}
            name={resolveSuggestedGroupCopy(community, locale)?.name ?? ""}
          />
        </GroupLink>
      ) : null}
      {tag ? (
        <Link
          className={CHIP_CLASS}
          onClick={open}
          to={`/topic/${encodeURIComponent(tag)}`}
        >
          <span aria-hidden className={ICON_CLASS}>
            <HashtagIcon className="size-icon-xs" />
          </span>
          <ChipWords kind={t("search.shortcutTopic")} name={`#${tag}`} />
        </Link>
      ) : null}
    </nav>
  );
};

export default SearchShortcuts;
