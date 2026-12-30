import { EllipsisHorizontalIcon } from "@heroicons/react/24/outline";
import { type PointerEvent, useEffect, useRef } from "react";
import cn from "@/helpers/cn";
import { ICON_MUTED_HOVER_CLASS } from "@/helpers/designSystem";
import { OPEN_POST_MENU_EVENT } from "@/helpers/openPostMenuEvent";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import {
  HEADER_ACTION_SLOT_CLASS,
  HEADER_ICON_TOUCH_TARGET_CLASS,
  ICON_TOUCH_TARGET_CLASS
} from "@/helpers/touchTargetStyles";
import { useLazyMenu } from "@/hooks/useLazyMenu";
import { useLocale } from "@/hooks/useLocale";
import type { PostMenuProps } from "./PostMenuDropdown";
import {
  postMenuLoader,
  preloadPostMenuItems,
  scheduleIdlePreload
} from "./postMenuItemsLoader";

const LONG_PRESS_MS = 420;

const PostMenu = (props: PostMenuProps) => {
  const { buttonClassName = "", post, touchTarget = "default" } = props;
  const { t } = useLocale();
  const { buttonProps, Menu, open, preload } = useLazyMenu(postMenuLoader);
  const longPressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    scheduleIdlePreload();
  }, []);

  const clearLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  useEffect(() => {
    // The real menu listens for this event itself.
    if (Menu) {
      return;
    }

    const handleOpenPostMenu = (event: Event) => {
      if (
        (event as CustomEvent<{ postId?: string }>).detail?.postId === post.id
      ) {
        open();
      }
    };

    window.addEventListener(OPEN_POST_MENU_EVENT, handleOpenPostMenu);
    return () =>
      window.removeEventListener(OPEN_POST_MENU_EVENT, handleOpenPostMenu);
  }, [Menu, open, post.id]);

  useEffect(() => clearLongPress, []);

  if (Menu) {
    return <Menu {...props} autoOpen />;
  }

  const preloadAll = () => {
    preload();
    void preloadPostMenuItems();
  };

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    preloadAll();

    if (event.pointerType === "touch") {
      longPressTimerRef.current = window.setTimeout(open, LONG_PRESS_MS);
    }
  };

  return (
    <div
      className={
        touchTarget === "header" ? HEADER_ACTION_SLOT_CLASS : "relative"
      }
    >
      <button
        {...buttonProps}
        aria-label={t("post.menu.more")}
        className={cn(
          touchTarget === "header"
            ? HEADER_ICON_TOUCH_TARGET_CLASS
            : ICON_TOUCH_TARGET_CLASS,
          ICON_MUTED_HOVER_CLASS,
          buttonClassName
        )}
        onClick={(event) => {
          stopEventPropagation(event);
          open();
        }}
        onFocus={preloadAll}
        onPointerCancel={clearLongPress}
        onPointerDown={handlePointerDown}
        onPointerEnter={preloadAll}
        onPointerUp={clearLongPress}
        type="button"
      >
        <EllipsisHorizontalIcon
          aria-hidden
          className="size-icon-lg text-text-secondary"
        />
      </button>
    </div>
  );
};

export default PostMenu;
