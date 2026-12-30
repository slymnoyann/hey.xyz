import { Menu, MenuButton, MenuItem } from "@headlessui/react";
import {
  ArrowUpOnSquareIcon,
  EllipsisHorizontalIcon,
  InboxArrowDownIcon,
  LinkIcon
} from "@heroicons/react/24/outline";
import { useRef } from "react";
import OverflowMenuItems from "@/components/Shared/OverflowMenuItems";
import XShareIcon from "@/components/Shared/ShareImage/XShareIcon";
import cn from "@/helpers/cn";
import { encodeURIComponentSafe } from "@/helpers/sanitizeUnpairedSurrogates";
import { canUseNativeShare, shareViaNative } from "@/helpers/shareNative";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import { useAutoOpenMenu } from "@/hooks/useAutoOpenMenu";
import useComposerIsEmpty from "@/hooks/useComposerIsEmpty";
import useCopyToClipboard from "@/hooks/useCopyToClipboard";
import type { LazyMenuProps } from "@/hooks/useLazyMenu";
import { useLocale } from "@/hooks/useLocale";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useNewPostModalStore } from "@/store/non-persisted/modal/useNewPostModalStore";
import { usePostStore } from "@/store/non-persisted/post/usePostStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";

const itemClassName = ({ focus }: { focus: boolean }) =>
  cn(
    { "dropdown-active": focus },
    "m-2 flex min-h-9 w-[calc(100%-1rem)] cursor-pointer items-center gap-2.5 rounded-control px-3 text-left text-sm"
  );

export interface BridgeShareMenuProps extends LazyMenuProps {
  /** Like the plain button it takes the place of. */
  buttonClassName: string;
  /** The form as it stands, for someone else to open. */
  link: string;
  /** The same, paid to the reader; null while nobody knows where to. */
  requestLink: string | null;
  /** English like every shared text: it is read in every language. */
  text: string;
}

/** The ways to pass the form on. */
const BridgeShareMenu = ({
  autoOpen = false,
  buttonClassName,
  link,
  requestLink,
  text
}: BridgeShareMenuProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const { openComposeModal } = useNewPostModalStore();
  const { setPostContent } = usePostStore();
  const isComposerEmpty = useComposerIsEmpty();
  const copyLink = useCopyToClipboard(link, t("post.menu.linkCopied"));
  const copyRequest = useCopyToClipboard(
    requestLink ?? link,
    t("lifi.requestCopied")
  );
  const nativePayload = { text, title: t("lifi.pageTitle"), url: link };
  const buttonRef = useRef<HTMLButtonElement>(null);
  useAutoOpenMenu(buttonRef, autoOpen);

  const handleShareOnHey = () => {
    if (!currentAccount) {
      setShowAuthModal(true, "login");
      return;
    }

    // A draft in progress is never overwritten for a share.
    if (isComposerEmpty) {
      setPostContent(`${text}\n${link}`);
    }

    openComposeModal();
  };

  return (
    <Menu as="div" className="relative">
      {({ close, open }) => (
        <>
          <MenuButton
            aria-label={t("stock.whatIf.share")}
            className={buttonClassName}
            ref={buttonRef}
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
              onClick={() => void copyLink()}
              type="button"
            >
              <LinkIcon aria-hidden className="size-icon-sm shrink-0" />
              {t("post.menu.copyLink")}
            </MenuItem>
            {requestLink ? (
              <MenuItem
                as="button"
                className={itemClassName}
                onClick={() => void copyRequest()}
                type="button"
              >
                <InboxArrowDownIcon
                  aria-hidden
                  className="size-icon-sm shrink-0"
                />
                {t("lifi.requestLink")}
              </MenuItem>
            ) : null}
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
                  `https://x.com/intent/tweet?text=${encodeURIComponentSafe(`${text}\n${link}`)}`,
                  "_blank",
                  "noopener,noreferrer"
                )
              }
              type="button"
            >
              <XShareIcon />
              {t("stock.shareOnX")}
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
  );
};

export default BridgeShareMenu;
