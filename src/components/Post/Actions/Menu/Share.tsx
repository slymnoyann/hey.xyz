import { ArrowUpOnSquareIcon } from "@heroicons/react/24/outline";
import {
  getPostActionChipCircleClassName,
  getPostActionChipControlRowClassName,
  getPostActionToneClassName,
  isPostActionChipChrome,
  type PostActionChrome,
  resolvePostActionIconClassName
} from "@/components/Post/Actions/postActionStyles";
import cn from "@/helpers/cn";
import { playIconMotion } from "@/helpers/iconMotion";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { createMenuLoader, useLazyMenu } from "@/hooks/useLazyMenu";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";
import type { ShareDropdownProps } from "./ShareDropdown";

const shareLoader = createMenuLoader<ShareDropdownProps>(
  () => import("./ShareDropdown")
);

interface ShareProps {
  chrome?: PostActionChrome;
  post: PostFragment;
  showCount?: boolean;
}

const Share = ({ chrome = "default", post, showCount = false }: ShareProps) => {
  const { t } = useLocale();
  const { buttonProps, Menu, open, preload } = useLazyMenu(shareLoader);

  return (
    <div
      className={cn(
        chrome === "reels"
          ? "text-white"
          : getPostActionToneClassName("share", false),
        getPostActionChipControlRowClassName(chrome)
      )}
      onClickCapture={(event) => {
        const row = event.currentTarget;

        // Clicks inside the open menu bubble here through React, not the DOM.
        if (row.contains(event.target as Node)) {
          playIconMotion(row.querySelector("svg"), "lift");
        }
      }}
    >
      {Menu ? (
        <Menu autoOpen chrome={chrome} post={post} showCount={showCount} />
      ) : (
        <div
          className={
            isPostActionChipChrome(chrome) ? "flex h-full w-full" : "relative"
          }
        >
          <button
            {...buttonProps}
            aria-label={t("post.menu.shareAria")}
            className={getPostActionChipCircleClassName(chrome, "share")}
            onClick={(event) => {
              stopEventPropagation(event);
              open();
            }}
            onPointerDown={preload}
            title={t("post.menu.share")}
            type="button"
          >
            <ArrowUpOnSquareIcon
              aria-hidden
              className={resolvePostActionIconClassName(chrome, showCount)}
            />
          </button>
        </div>
      )}
    </div>
  );
};

export default Share;
