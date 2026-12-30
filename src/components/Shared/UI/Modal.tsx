import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { cva, type VariantProps } from "class-variance-authority";
import type { CSSProperties, ReactNode, SyntheticEvent } from "react";
import { Fragment, memo, useRef } from "react";
import DialogContent from "@/components/Shared/UI/DialogContent";
import OverlayBackdrop from "@/components/Shared/UI/OverlayBackdrop";
import SheetGrabber from "@/components/Shared/UI/SheetGrabber";
import cn from "@/helpers/cn";
import { COMPACT_COMPOSER_MAX_WIDTH_QUERY } from "@/helpers/mobileFeedPerformance";
import { SURFACE_FLOAT_MODAL_CLASS } from "@/helpers/surfaceLayers";
import {
  T_MODAL_ENTER,
  T_MODAL_LEAVE,
  T_PANEL_ENTER,
  T_PANEL_LEAVE
} from "@/helpers/transitionsDev";
import { useMediaQuery } from "@/hooks/browserHooks";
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

const modalVariants = cva(
  cn(
    "relative z-local w-full text-left",
    "ring-1 ring-border-default",
    SURFACE_FLOAT_MODAL_CLASS
  ),
  {
    defaultVariants: { size: "sm" },
    variants: {
      size: {
        lg: "lg:max-w-5xl",
        md: "lg:max-w-3xl",
        sm: "lg:max-w-[32.5rem]",
        xs: "lg:max-w-[25rem]"
      }
    }
  }
);

/**
 * A sheet spans a phone. On a tablet a short form that wide is a row of bars, so
 * the small dialogs keep the width of a page there, in the middle.
 */
const TABLET_SHEET_CLASS = "self-center sm:max-w-[32.5rem]";

interface ModalProps extends VariantProps<typeof modalVariants> {
  children: ReactNode | ReactNode[];
  onClose?: () => void;
  show: boolean;
  title?: ReactNode;
}

const Modal = (props: ModalProps) => {
  const { t } = useLocale();
  const panelRef = useRef<HTMLDivElement>(null);
  const isCompactSheet = useMediaQuery(COMPACT_COMPOSER_MAX_WIDTH_QUERY);
  const { dialogProps, isClosing, isOpen, isShown, mounted, transitionProps } =
    useDialogLeave(props.show);
  const {
    children,
    onClose,
    size = "sm",
    title
  } = useLastShown(isShown, props);
  const viewportFrame = useVisualViewportFrame(isShown && isCompactSheet);

  useFreezeBackgroundScroll(mounted);
  useCloseOnRouteChange(isShown, onClose);

  const { grabberTouchHandlers, isDragging, panelDragStyle } =
    useSheetDragDismiss({
      enabled: isCompactSheet && isShown,
      onDismiss: onClose
    });

  const panelMaxHeight = isCompactSheet
    ? getSheetPanelMaxHeight(viewportFrame)
    : "min(92dvh, 720px)";

  const handleClose = (event: SyntheticEvent) => {
    event.stopPropagation();
    onClose?.();
  };

  const sheetFrameStyle = isCompactSheet
    ? getSheetViewportFrameStyle(viewportFrame)
    : undefined;

  const panelStyle = {
    maxHeight: panelMaxHeight,
    ...panelDragStyle,
    transition: isDragging ? "none" : undefined
  } satisfies CSSProperties;

  const panelClassName = isCompactSheet
    ? cn(
        modalVariants({ size }),
        "t-panel-slide !my-0 !rounded-b-none flex max-w-none flex-col overflow-hidden rounded-t-panel pb-[env(safe-area-inset-bottom,0px)] align-bottom shadow-elevated",
        (size === "sm" || size === "xs") && TABLET_SHEET_CLASS,
        isOpen && "is-open"
      )
    : cn(
        modalVariants({ size }),
        "t-modal my-0 flex flex-col overflow-hidden rounded-panel align-top sm:my-8",
        isOpen && "is-open",
        isClosing && "is-closing"
      );

  return (
    <Transition as={Fragment} {...transitionProps}>
      <Dialog
        {...dialogProps}
        as="div"
        className={cn(
          "fixed inset-0 z-modal overscroll-contain",
          isCompactSheet
            ? "overflow-hidden"
            : "flex min-h-dvh items-center justify-center overflow-x-hidden overflow-y-hidden p-4 [overflow-anchor:none] sm:p-6"
        )}
        initialFocus={panelRef}
        onClose={() => onClose?.()}
      >
        <OverlayBackdrop
          isOpen={isOpen}
          isSheet={isCompactSheet}
          onClick={handleClose}
        />
        <div
          className={cn(
            "w-full",
            isCompactSheet
              ? "pointer-events-none fixed z-local flex flex-col items-stretch justify-end"
              : "relative z-local flex justify-center [overflow-anchor:none]"
          )}
          style={sheetFrameStyle}
        >
          <TransitionChild
            as={Fragment}
            enter={isCompactSheet ? T_PANEL_ENTER : T_MODAL_ENTER}
            leave={isCompactSheet ? T_PANEL_LEAVE : T_MODAL_LEAVE}
          >
            <DialogPanel
              className={cn(panelClassName, "outline-none")}
              onTouchMove={(event) => {
                if (!isCompactSheet) {
                  return;
                }
                event.stopPropagation();
              }}
              ref={panelRef}
              style={panelStyle}
              tabIndex={-1}
            >
              {isCompactSheet && onClose ? (
                <SheetGrabber {...grabberTouchHandlers} />
              ) : null}
              {title ? (
                <DialogTitle className="divider flex shrink-0 items-center justify-between px-4 py-2.5 sm:px-5">
                  <span className="font-semibold text-lg tracking-tight">
                    {title}
                  </span>
                  {onClose ? (
                    <button
                      aria-label={t("common.accessibility.close")}
                      // 36px to look at on a phone, 44px to touch.
                      className="relative inline-flex size-9 items-center justify-center rounded-full text-text-secondary transition-[background-color,color,transform] duration-150 ease-standard before:absolute before:-inset-1 before:content-[''] hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover active:scale-95 motion-reduce:active:scale-100 sm:size-11"
                      onClick={(e) => {
                        e.stopPropagation();
                        onClose();
                      }}
                      type="button"
                    >
                      <XMarkIcon aria-hidden className="size-icon-lg" />
                    </button>
                  ) : null}
                </DialogTitle>
              ) : null}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                <DialogContent isShown={isShown}>{children}</DialogContent>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
};

export default memo(Modal);
