import { Menu, MenuButton, MenuItem } from "@headlessui/react";
import {
  ArrowUpOnSquareIcon,
  EllipsisHorizontalIcon,
  LinkIcon,
  StarIcon as StarOutlineIcon
} from "@heroicons/react/24/outline";
import { StarIcon as StarSolidIcon } from "@heroicons/react/24/solid";
import OverflowMenuItems from "@/components/Shared/OverflowMenuItems";
import XShareIcon from "@/components/Shared/ShareImage/XShareIcon";
import { SITE_URL } from "@/data/constants";
import cn from "@/helpers/cn";
import { hapticSelection, hapticSuccess } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { formatStockCurrency } from "@/helpers/intl/formatStockCurrency";
import { encodeURIComponentSafe } from "@/helpers/sanitizeUnpairedSurrogates";
import { canUseNativeShare, shareViaNative } from "@/helpers/shareNative";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import {
  buildStockDetailPath,
  formatStockSymbol,
  type TokenizedStockCatalogToken
} from "@/helpers/tokenizedStocks";
import { spokenCompanyName } from "@/helpers/tokenizedStockTrade/portfolioShare";
import useComposerIsEmpty from "@/hooks/useComposerIsEmpty";
import useCopyToClipboard from "@/hooks/useCopyToClipboard";
import { useLocale } from "@/hooks/useLocale";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useStockWatchlistStore } from "@/store/persisted/useStockWatchlistStore";

const HEADER_BUTTON_CLASS = cn(
  "inline-flex size-11 items-center justify-center rounded-full text-text-secondary transition-[background-color,color,transform] duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary active:scale-90 motion-reduce:active:scale-100",
  FOCUS_RING_CLASS
);

const itemClassName = ({ focus }: { focus: boolean }) =>
  cn(
    { "dropdown-active": focus },
    "m-2 flex min-h-9 w-[calc(100%-1rem)] cursor-pointer items-center gap-2.5 rounded-control px-3 text-left text-sm"
  );

const WatchButton = ({ contractAddress }: { contractAddress: string }) => {
  const { t } = useLocale();
  const { contracts, toggleContract } = useStockWatchlistStore();
  const isWatched = contracts.includes(contractAddress.toLowerCase());
  const label = t(
    isWatched ? "stock.browse.watchlistRemove" : "stock.browse.watchlistAdd"
  );
  const Icon = isWatched ? StarSolidIcon : StarOutlineIcon;

  return (
    <button
      aria-label={label}
      aria-pressed={isWatched}
      className={cn(
        HEADER_BUTTON_CLASS,
        isWatched && "text-warning-500 hover:text-warning-500"
      )}
      onClick={() => {
        if (isWatched) {
          hapticSelection();
        } else {
          hapticSuccess();
        }

        toggleContract(contractAddress);
      }}
      title={label}
      type="button"
    >
      <Icon
        aria-hidden
        className={cn("size-icon-xl", isWatched && "action-pop")}
        key={String(isWatched)}
      />
    </button>
  );
};

/** Star and share, in the page's header where they stay in reach. */
const StockPageActions = ({ token }: { token: TokenizedStockCatalogToken }) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const { openComposeModal } = useNewPostModalStore();
  const { setPostContent } = usePostStore();
  const isComposerEmpty = useComposerIsEmpty();
  const symbol = formatStockSymbol(token.symbol);
  const url = `${SITE_URL}${buildStockDetailPath(token.symbol)}`;
  // English like every shared stock text: it is read in every language.
  const text = `${spokenCompanyName(token.name)} ${symbol}${token.price === null ? "" : ` at ${formatStockCurrency(token.price, "en")}`} on Hey`;
  const copyLink = useCopyToClipboard(url, t("post.menu.linkCopied"));
  const nativePayload = { text, title: symbol, url };

  const handleShareOnHey = () => {
    if (!currentAccount) {
      setShowAuthModal(true, "login");
      return;
    }

    // The cashtag turns into the stock's live card in the post.
    if (isComposerEmpty) {
      setPostContent(`${symbol} `);
    }

    openComposeModal();
  };

  return (
    <div className="flex items-center">
      <WatchButton contractAddress={token.contractAddress} />
      <Menu as="div" className="relative">
        {({ close, open }) => (
          <>
            <MenuButton
              aria-label={t("stock.whatIf.share")}
              className={HEADER_BUTTON_CLASS}
              title={t("stock.whatIf.share")}
            >
              <ArrowUpOnSquareIcon aria-hidden className="size-icon-xl" />
            </MenuButton>
            <OverflowMenuItems
              anchor="bottom end"
              close={close}
              dropdownClassName={cn(
                "z-anchored mt-1 w-max min-w-48 origin-top-right rounded-control border border-border-default focus:outline-hidden",
                SURFACE_FLOAT_DROPDOWN_CLASS
              )}
              open={open}
              origin="top-right"
              staticItems={false}
            >
              <MenuItem
                as="button"
                className={itemClassName}
                onClick={handleShareOnHey}
                type="button"
              >
                <img
                  alt=""
                  className="size-4"
                  height={16}
                  src="/logo-nav.png"
                  width={16}
                />
                {t("stock.shareOnHey")}
              </MenuItem>
              <MenuItem
                as="button"
                className={itemClassName}
                onClick={() =>
                  window.open(
                    `https://x.com/intent/tweet?text=${encodeURIComponentSafe(`${text}\n${url}`)}`,
                    "_blank",
                    "noopener,noreferrer"
                  )
                }
                type="button"
              >
                <XShareIcon />
                {t("stock.shareOnX")}
              </MenuItem>
              <MenuItem
                as="button"
                className={itemClassName}
                onClick={() => void copyLink()}
                type="button"
              >
                <LinkIcon aria-hidden className="size-icon-sm shrink-0" />
                {t("post.menu.copyLink")}
              </MenuItem>
              {canUseNativeShare(nativePayload) ? (
                <MenuItem
                  as="button"
                  className={itemClassName}
                  onClick={() => void shareViaNative(nativePayload)}
                  type="button"
                >
                  <EllipsisHorizontalIcon
                    aria-hidden
                    className="size-icon-sm shrink-0"
                  />
                  {t("stock.whatIf.share")}
                </MenuItem>
              ) : null}
            </OverflowMenuItems>
          </>
        )}
      </Menu>
    </div>
  );
};

export default StockPageActions;
