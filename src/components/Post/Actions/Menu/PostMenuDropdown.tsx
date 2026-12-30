import { Menu, MenuButton } from "@headlessui/react";
import { EllipsisHorizontalIcon } from "@heroicons/react/24/outline";
import {
  Fragment,
  lazy,
  type PointerEvent,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useRef
} from "react";
import OverflowMenuItems from "@/components/Shared/OverflowMenuItems";
import cn from "@/helpers/cn";
import { ICON_MUTED_HOVER_CLASS } from "@/helpers/designSystem";
import { hapticSelection } from "@/helpers/haptics";
import { optionalImport } from "@/helpers/lazyWithRetry";
import { OPEN_POST_MENU_EVENT } from "@/helpers/openPostMenuEvent";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { SURFACE_FLOAT_DROPDOWN_CLASS } from "@/helpers/surfaceLayers";
import {
  HEADER_ACTION_SLOT_CLASS,
  HEADER_ICON_TOUCH_TARGET_CLASS,
  ICON_TOUCH_TARGET_CLASS
} from "@/helpers/touchTargetStyles";
import { useAutoOpenMenu } from "@/hooks/useAutoOpenMenu";
import type { LazyMenuProps } from "@/hooks/useLazyMenu";
import { useLocale } from "@/hooks/useLocale";
import type { PostFragment } from "@/indexer/generated";
import { preloadPostMenuItems } from "./postMenuItemsLoader";

const LazyPostMenuItems = lazy(() => optionalImport(preloadPostMenuItems));

export interface PostMenuProps extends LazyMenuProps {
  buttonClassName?: string;
  darkSurface?: boolean;
  extraItems?: ReactNode;
  hideFollow?: boolean;
  menuItemsClassName?: string;
  post: PostFragment;
  touchTarget?: "default" | "header";
}

const PostMenuDropdown = ({
  autoOpen = false,
  buttonClassName = "",
  darkSurface = false,
  extraItems,
  hideFollow = false,
  menuItemsClassName = "",
  post,
  touchTarget = "default"
}: PostMenuProps) => {
  const { t } = useLocale();

  const iconClassName = "size-icon-lg";
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  useAutoOpenMenu(menuButtonRef, autoOpen);
  const longPressTimerRef = useRef<number | null>(null);
  const didLongPressRef = useRef(false);

  const handleOpenMenu = useCallback(() => {
    menuButtonRef.current?.click();
  }, []);

  useEffect(() => {
    const handleOpenPostMenu = (event: Event) => {
      const postId = (event as CustomEvent<{ postId?: string }>).detail?.postId;
      if (postId !== post.id) {
        return;
      }

      handleOpenMenu();
    };

    window.addEventListener(OPEN_POST_MENU_EVENT, handleOpenPostMenu);
    return () => {
      window.removeEventListener(OPEN_POST_MENU_EVENT, handleOpenPostMenu);
    };
  }, [handleOpenMenu, post.id]);

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "touch") {
      return;
    }

    didLongPressRef.current = false;
    longPressTimerRef.current = window.setTimeout(() => {
      didLongPressRef.current = true;
      handleOpenMenu();
    }, 420);
  };

  const handlePointerEnd = () => {
    if (longPressTimerRef.current != null) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const menuWrapperClass =
    touchTarget === "header" ? HEADER_ACTION_SLOT_CLASS : "relative";

  const menuButtonClass =
    touchTarget === "header"
      ? HEADER_ICON_TOUCH_TARGET_CLASS
      : ICON_TOUCH_TARGET_CLASS;

  return (
    <Menu as="div" className={menuWrapperClass}>
      {({ close, open }) => (
        <>
          <MenuButton as={Fragment}>
            <button
              aria-label={t("post.menu.more")}
              className={cn(
                menuButtonClass,
                ICON_MUTED_HOVER_CLASS,
                buttonClassName
              )}
              onClick={(e) => {
                stopEventPropagation(e);
                if (didLongPressRef.current) {
                  didLongPressRef.current = false;
                  return;
                }
                umami.track("open_post_menu");
                hapticSelection();
              }}
              onFocus={() => void preloadPostMenuItems()}
              onPointerCancel={handlePointerEnd}
              onPointerDown={(event) => {
                void preloadPostMenuItems();
                handlePointerDown(event);
              }}
              onPointerEnter={() => void preloadPostMenuItems()}
              onPointerUp={handlePointerEnd}
              ref={menuButtonRef}
              type="button"
            >
              <EllipsisHorizontalIcon
                aria-hidden
                className={cn("text-text-secondary", iconClassName)}
              />
            </button>
          </MenuButton>
          <OverflowMenuItems
            close={close}
            dropdownClassName={cn(
              "z-menu mt-2 w-max min-w-48 max-w-72 origin-top-right focus:outline-hidden",
              SURFACE_FLOAT_DROPDOWN_CLASS,
              darkSurface && "dark z-menu-overlay text-text-primary",
              menuItemsClassName
            )}
            open={open}
            sheetClassName={darkSurface ? "dark text-text-primary" : undefined}
          >
            <Suspense fallback={null}>
              <LazyPostMenuItems
                extraItems={extraItems}
                hideFollow={hideFollow}
                post={post}
              />
            </Suspense>
          </OverflowMenuItems>
        </>
      )}
    </Menu>
  );
};

export default PostMenuDropdown;
