import { MenuItems, Transition, TransitionChild } from "@headlessui/react";
import type { CSSProperties, ReactNode, SyntheticEvent } from "react";
import { Fragment } from "react";
import { createPortal } from "react-dom";
import MenuTransition from "@/components/Shared/MenuTransition";
import SheetGrabber from "@/components/Shared/UI/SheetGrabber";
import cn from "@/helpers/cn";
import { OVERLAY_BACKDROP_CLASS } from "@/helpers/designSystem";
import { COMPACT_COMPOSER_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import { motionWaitMs } from "@/helpers/motion";
import { SURFACE_FLOAT_MODAL_CLASS } from "@/helpers/surfaceLayers";
import { T_PANEL_ENTER, T_PANEL_LEAVE } from "@/helpers/transitionsDev";
import { useMediaQuery } from "@/hooks/browserHooks";
import useLastShown from "@/hooks/useLastShown";
import { useLocale } from "@/hooks/useLocale";
import useSheetDragDismiss from "@/hooks/useSheetDragDismiss";
import useTPresence from "@/hooks/useTPresence";
import useVisualViewportFrame, {
  getSheetPanelMaxHeight,
  getSheetViewportFrameStyle
} from "@/hooks/useVisualViewportFrame";

type MenuOrigin =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

interface OverflowMenuItemsProps {
  anchor?: "bottom end" | "bottom start" | "top end" | "top start";
  children: ReactNode;
  close: () => void;
  dropdownClassName: string;
  modal?: boolean;
  open: boolean;
  origin?: MenuOrigin;
  sheetClassName?: string;
  staticItems?: boolean;
}

const GHOST_CLICK_SUPPRESS_MS = 500;

const suppressGhostClick = (): void => {
  const handleClick = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();
  };

  document.addEventListener("click", handleClick, true);
  window.setTimeout(() => {
    document.removeEventListener("click", handleClick, true);
  }, GHOST_CLICK_SUPPRESS_MS);
};

const stopThrough = (event: SyntheticEvent): void => {
  event.stopPropagation();
};

const OverflowMenuItems = ({
  anchor = "bottom end",
  children,
  close,
  dropdownClassName,
  modal,
  open,
  origin = "top-right",
  sheetClassName,
  staticItems = true
}: OverflowMenuItemsProps) => {
  const { t } = useLocale();
  const isSheet = useMediaQuery(COMPACT_COMPOSER_MAX_WIDTH_QUERY);
  const { handleAfterLeave, isOpen, mounted } = useTPresence(
    open,
    motionWaitMs("slow")
  );
  // Held: the action just picked changes the menu ("Repost" is now "Undo
  // repost") while it leaves.
  const items = useLastShown(open, children);
  const viewportFrame = useVisualViewportFrame(Boolean(isSheet && open));

  const handleDismiss = (event?: SyntheticEvent): void => {
    event?.preventDefault();
    event?.stopPropagation();
    suppressGhostClick();
    close();
  };

  const { grabberTouchHandlers, isDragging, panelDragStyle } =
    useSheetDragDismiss({
      enabled: Boolean(isSheet && open),
      onDismiss: () => {
        suppressGhostClick();
        close();
      }
    });

  if (!isSheet) {
    return (
      <MenuTransition origin={origin} show={open}>
        <MenuItems
          anchor={anchor}
          className={dropdownClassName}
          modal={modal}
          static={staticItems}
        >
          {items}
        </MenuItems>
      </MenuTransition>
    );
  }

  if (!mounted || typeof document === "undefined") {
    return null;
  }

  const panelMaxHeight = getSheetPanelMaxHeight(viewportFrame);
  const sheetFrameStyle = getSheetViewportFrameStyle(viewportFrame);
  const panelStyle = {
    maxHeight: panelMaxHeight,
    ...panelDragStyle,
    transition: isDragging ? "none" : undefined
  } satisfies CSSProperties;

  return createPortal(
    <Transition afterLeave={handleAfterLeave} as={Fragment} show={open}>
      <div
        className={cn(
          "fixed inset-0 z-alert overflow-hidden overscroll-contain",
          sheetClassName
        )}
        onClick={stopThrough}
        onPointerDown={stopThrough}
        onPointerUp={stopThrough}
      >
        <TransitionChild
          as={Fragment}
          enter="ease-standard duration-200"
          enterFrom="opacity-0 motion-reduce:opacity-100"
          enterTo="opacity-100"
          leave="ease-standard duration-150"
          leaveFrom="opacity-100"
          leaveTo="opacity-0 motion-reduce:opacity-100"
        >
          <button
            aria-label={t("common.accessibility.close")}
            className={cn("absolute inset-0", OVERLAY_BACKDROP_CLASS)}
            onClick={handleDismiss}
            onPointerDown={handleDismiss}
            type="button"
          />
        </TransitionChild>
        <div
          className="pointer-events-none absolute inset-0 z-local flex flex-col items-stretch justify-end"
          style={sheetFrameStyle}
        >
          <TransitionChild
            as={Fragment}
            enter={T_PANEL_ENTER}
            leave={T_PANEL_LEAVE}
          >
            <div
              className={cn(
                "t-panel-slide pointer-events-auto w-full rounded-t-panel pt-1 shadow-elevated",
                SURFACE_FLOAT_MODAL_CLASS,
                isOpen && "is-open"
              )}
              onClick={stopThrough}
              onPointerDown={stopThrough}
              onPointerUp={stopThrough}
              style={panelStyle}
            >
              <SheetGrabber {...grabberTouchHandlers} />
              <MenuItems
                className="max-h-[min(70dvh,32rem)] overflow-y-auto overscroll-contain pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] focus:outline-hidden"
                modal={false}
                portal={false}
                static
              >
                {items}
              </MenuItems>
            </div>
          </TransitionChild>
        </div>
      </div>
    </Transition>,
    document.body
  );
};

export default OverflowMenuItems;
