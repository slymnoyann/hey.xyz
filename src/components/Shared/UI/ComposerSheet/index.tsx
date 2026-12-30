import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { CSSProperties, ReactNode, SyntheticEvent } from "react";
import {
  Fragment,
  memo,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useSyncExternalStore
} from "react";
import { LAYOUT_COMPOSER_FEED_WIDTH_CLASS } from "@/components/Shared/layoutShell";
import DialogContent from "@/components/Shared/UI/DialogContent";
import LeaveStill from "@/components/Shared/UI/LeaveStill";
import OverlayBackdrop from "@/components/Shared/UI/OverlayBackdrop";
import SheetGrabber from "@/components/Shared/UI/SheetGrabber";
import cn from "@/helpers/cn";
import { hapticSelection } from "@/helpers/haptics";
import { COMPACT_COMPOSER_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import { motionWaitMs } from "@/helpers/motion";
import { SURFACE_FLOAT_MODAL_CLASS } from "@/helpers/surfaceLayers";
import {
  T_MODAL_ENTER,
  T_MODAL_LEAVE,
  T_PANEL_ENTER,
  T_PANEL_LEAVE
} from "@/helpers/transitionsDev";
import useCloseOnRouteChange from "@/hooks/useCloseOnRouteChange";
import useDialogLeave from "@/hooks/useDialogLeave";
import useFreezeBackgroundScroll from "@/hooks/useFreezeBackgroundScroll";
import useLastShown from "@/hooks/useLastShown";
import { useLocale } from "@/hooks/useLocale";
import useSheetDragDismiss from "@/hooks/useSheetDragDismiss";
import useVisualViewportFrame, {
  getSheetPanelMaxHeight,
  getSheetViewportFrameStyle
} from "@/hooks/useVisualViewportFrame";

interface ComposerSheetProps {
  children: ReactNode;
  darkSurface?: boolean;
  onClose?: () => void;
  show: boolean;
  title?: ReactNode;
  /**
   * `overlay` renders inside a parent Dialog without a second Headless Dialog
   * (sibling/nested Dialogs become inert and block the editor).
   */
  mode?: "dialog" | "overlay";
}

const OPENING_DISMISS_GUARD_MS = motionWaitMs("slow", 100);

const subscribeCompactComposerViewport = (onStoreChange: () => void) => {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const media = window.matchMedia(COMPACT_COMPOSER_MAX_WIDTH_QUERY);
  media.addEventListener("change", onStoreChange);
  return () => media.removeEventListener("change", onStoreChange);
};

const getCompactComposerViewportSnapshot = () =>
  window.matchMedia(COMPACT_COMPOSER_MAX_WIDTH_QUERY).matches;

const getCompactComposerViewportServerSnapshot = () => false;

const ComposerSheet = (props: ComposerSheetProps) => {
  const { t } = useLocale();
  const titleId = useId();
  const isCompactViewport = useSyncExternalStore(
    subscribeCompactComposerViewport,
    getCompactComposerViewportSnapshot,
    getCompactComposerViewportServerSnapshot
  );
  const isComposerSheet = isCompactViewport;
  const {
    dialogProps,
    isClosing,
    isOpen,
    isShown: show,
    mounted,
    transitionProps
  } = useDialogLeave(
    props.show,
    motionWaitMs(isComposerSheet ? "slow" : "quick")
  );
  const {
    children,
    darkSurface = false,
    mode = "dialog",
    onClose,
    title
  } = useLastShown(show, props);
  const viewportFrame = useVisualViewportFrame(show && isComposerSheet);
  const isOverlay = mode === "overlay";
  const openedAtRef = useRef(0);

  useLayoutEffect(() => {
    if (show) {
      openedAtRef.current = Date.now();
    }
  }, [show]);

  const isOpeningGesture = () =>
    Date.now() - openedAtRef.current < OPENING_DISMISS_GUARD_MS;

  const handleRequestClose = useCallback(() => {
    if (Date.now() - openedAtRef.current < OPENING_DISMISS_GUARD_MS) {
      return;
    }

    onClose?.();
  }, [onClose]);

  useCloseOnRouteChange(show, onClose);

  useFreezeBackgroundScroll(!isOverlay && mounted);
  const handleCancel = () => {
    if (isOpeningGesture()) {
      return;
    }

    hapticSelection();
    onClose?.();
  };

  const { grabberTouchHandlers, isDragging, panelDragStyle } =
    useSheetDragDismiss({
      enabled: isComposerSheet && show,
      onDismiss: handleCancel
    });

  const composerPanelMaxHeight = isComposerSheet
    ? getSheetPanelMaxHeight(viewportFrame)
    : "min(92dvh, 900px)";

  const handleClose = (event: SyntheticEvent) => {
    event.stopPropagation();
    handleRequestClose();
  };

  const composerSheetFrameStyle = isComposerSheet
    ? getSheetViewportFrameStyle(viewportFrame)
    : undefined;

  const panelStyle = {
    maxHeight: composerPanelMaxHeight,
    ...panelDragStyle,
    transition: isDragging ? "none" : undefined
  } satisfies CSSProperties;

  const composerDockClassName = cn(
    "pointer-events-none z-local flex w-full flex-col justify-end",
    "items-stretch min-[796px]:items-center"
  );

  const panelClassName = isComposerSheet
    ? cn(
        "t-panel-slide block text-left align-bottom",
        LAYOUT_COMPOSER_FEED_WIDTH_CLASS,
        SURFACE_FLOAT_MODAL_CLASS,
        "flex flex-col overflow-hidden rounded-t-control shadow-elevated",
        "!my-0 sm:!my-0 pb-[env(safe-area-inset-bottom,0px)]",
        "!rounded-b-none min-[796px]:mb-6 min-[796px]:rounded-control min-[796px]:!rounded-b-control",
        isOpen && "is-open",
        isClosing && "is-closing"
      )
    : cn(
        LAYOUT_COMPOSER_FEED_WIDTH_CLASS,
        "t-modal my-0 flex flex-col overflow-hidden rounded-panel text-left align-top sm:my-0",
        SURFACE_FLOAT_MODAL_CLASS,
        isOpen && "is-open",
        isClosing && "is-closing"
      );

  const closeButton = onClose ? (
    isComposerSheet ? (
      <button
        aria-label={t("home.composer.cancel")}
        className={cn(
          "-ml-2 inline-flex min-h-9 min-w-[4.5rem] items-center justify-start rounded-control px-2",
          "font-semibold text-brand-text text-sm transition-colors",
          "hover:bg-brand-500/10 hover:text-brand-text",
          "focus-visible:bg-brand-500/10 focus-visible:text-brand-text",
          "active:text-brand-700",
          "sm:min-h-11 sm:text-base"
        )}
        onClick={(event) => {
          event.stopPropagation();
          handleCancel();
        }}
        type="button"
      >
        {t("home.composer.cancel")}
      </button>
    ) : (
      <button
        aria-label={t("common.accessibility.close")}
        className="inline-flex size-9 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover sm:size-11"
        onClick={(event) => {
          event.stopPropagation();
          handleCancel();
        }}
        type="button"
      >
        <XMarkIcon aria-hidden className="size-icon-lg" />
      </button>
    )
  ) : null;

  const titleClassName = cn(
    "min-w-0 truncate font-semibold text-text-primary leading-none tracking-tight",
    isComposerSheet ? "text-center text-base" : "text-left text-lg"
  );

  const titleNode = title ? (
    isOverlay ? (
      <b className={titleClassName} id={titleId}>
        {title}
      </b>
    ) : (
      <DialogTitle as="b" className={titleClassName}>
        {title}
      </DialogTitle>
    )
  ) : null;

  const titleRow = title ? (
    isComposerSheet ? (
      <div className="divider grid min-h-9 shrink-0 grid-cols-[minmax(4.5rem,auto)_1fr_minmax(4.5rem,auto)] items-center px-4 py-1 sm:min-h-11 sm:px-5">
        {closeButton ?? <span aria-hidden />}
        {titleNode}
        <span aria-hidden />
      </div>
    ) : (
      <div className="divider flex min-h-11 shrink-0 items-center justify-between px-4 py-2 sm:px-5">
        {titleNode}
        {closeButton}
      </div>
    )
  ) : null;

  const panelBody = (
    <>
      {isComposerSheet && onClose ? (
        <SheetGrabber {...grabberTouchHandlers} />
      ) : null}
      {titleRow}
      <DialogContent isShown={show}>
        <LeaveStill className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {children}
        </LeaveStill>
      </DialogContent>
    </>
  );

  useEffect(() => {
    if (!show) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) {
        return;
      }

      const nestedLayer = document.querySelector(
        '[role="listbox"], [role="menu"]'
      );
      const openDialogs = document.querySelectorAll('[role="dialog"]');

      if (nestedLayer || openDialogs.length > 1) {
        return;
      }

      event.stopPropagation();
      handleRequestClose();
    };

    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [handleRequestClose, show]);

  if (isOverlay) {
    if (!mounted) {
      return null;
    }

    return (
      <div
        aria-labelledby={title ? titleId : undefined}
        aria-modal="true"
        className={cn(
          "pointer-events-auto absolute inset-0 z-toast overscroll-contain",
          darkSurface && "dark text-text-primary"
        )}
        inert={!show}
        role="dialog"
      >
        <OverlayBackdrop
          isOpen={isOpen}
          isSheet={isComposerSheet}
          onClick={handleClose}
        />
        <div
          className={cn(composerDockClassName, "absolute inset-0")}
          style={composerSheetFrameStyle}
        >
          <div
            className={panelClassName}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => event.stopPropagation()}
            onTouchMove={(event) => {
              if (!isComposerSheet) {
                return;
              }

              event.stopPropagation();
            }}
            style={panelStyle}
          >
            {panelBody}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Transition as={Fragment} {...transitionProps}>
      <Dialog
        {...dialogProps}
        as="div"
        className={cn(
          "fixed inset-0 z-modal overscroll-contain",
          isComposerSheet
            ? "overflow-hidden"
            : "flex min-h-dvh items-center justify-center overflow-x-hidden overflow-y-hidden p-4 [overflow-anchor:none] sm:p-6"
        )}
        onClose={handleRequestClose}
      >
        <OverlayBackdrop
          isOpen={isOpen}
          isSheet={isComposerSheet}
          onClick={handleClose}
        />
        <div
          className={cn(
            "w-full",
            isComposerSheet
              ? cn(composerDockClassName, "fixed")
              : "relative z-local flex justify-center [overflow-anchor:none]"
          )}
          style={composerSheetFrameStyle}
        >
          <TransitionChild
            as={Fragment}
            enter={isComposerSheet ? T_PANEL_ENTER : T_MODAL_ENTER}
            leave={isComposerSheet ? T_PANEL_LEAVE : T_MODAL_LEAVE}
          >
            <DialogPanel
              className={panelClassName}
              onTouchMove={(event) => {
                if (!isComposerSheet) {
                  return;
                }

                event.stopPropagation();
              }}
              style={panelStyle}
            >
              {panelBody}
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
};

export default memo(ComposerSheet);
