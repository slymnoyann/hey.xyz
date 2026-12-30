import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild
} from "@headlessui/react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import type { CSSProperties, ReactNode, SyntheticEvent } from "react";
import { Fragment, memo, useRef, useState } from "react";
import SoftErrorBoundary from "@/components/Common/SoftErrorBoundary";
import Button from "@/components/Shared/UI/Button";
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
import useLastShown from "@/hooks/useLastShown";
import { useLocale } from "@/hooks/useLocale";
import useSheetDragDismiss from "@/hooks/useSheetDragDismiss";
import useVisualViewportFrame, {
  getSheetPanelMaxHeight,
  getSheetViewportFrameStyle
} from "@/hooks/useVisualViewportFrame";

interface AuthShellProps {
  children: ReactNode;
  onClose: () => void;
  preventDismiss?: boolean;
  show: boolean;
  title: ReactNode;
}

const AuthShell = (props: AuthShellProps) => {
  const { t } = useLocale();
  const [boundaryKey, setBoundaryKey] = useState(0);
  const panelRef = useRef<HTMLDivElement>(null);
  const isMobileSheet = useMediaQuery(COMPACT_COMPOSER_MAX_WIDTH_QUERY);
  const { dialogProps, isClosing, isOpen, isShown, transitionProps } =
    useDialogLeave(props.show);
  const {
    children,
    onClose,
    preventDismiss = false,
    title
  } = useLastShown(isShown, props);
  const viewportFrame = useVisualViewportFrame(isShown && isMobileSheet);
  const canDragDismiss = isMobileSheet && !preventDismiss;
  const { grabberTouchHandlers, isDragging, panelDragStyle } =
    useSheetDragDismiss({
      enabled: canDragDismiss && isShown,
      onDismiss: onClose
    });

  const panelMaxHeight = isMobileSheet
    ? getSheetPanelMaxHeight(viewportFrame)
    : "min(92dvh, 720px)";

  const handleBackdropClose = (event: SyntheticEvent) => {
    event.stopPropagation();
    if (preventDismiss) {
      return;
    }
    onClose();
  };

  const handleDialogClose = () => {
    if (preventDismiss) {
      return;
    }
    onClose();
  };
  useCloseOnRouteChange(isShown, onClose);

  const sheetFrameStyle = isMobileSheet
    ? getSheetViewportFrameStyle(viewportFrame)
    : undefined;

  const panelStyle = {
    maxHeight: panelMaxHeight,
    ...panelDragStyle,
    transition: isDragging ? "none" : undefined
  } satisfies CSSProperties;

  const panelClassName = isMobileSheet
    ? cn(
        "t-panel-slide block w-full max-w-none text-left align-bottom",
        SURFACE_FLOAT_MODAL_CLASS,
        "!my-0 !rounded-b-none sm:!my-0 flex flex-col overflow-hidden rounded-t-control pb-[env(safe-area-inset-bottom,0px)] shadow-elevated sm:max-w-none sm:align-bottom",
        isOpen && "is-open"
      )
    : cn(
        "sm:max-w-lg",
        "t-modal my-0 flex w-full flex-col overflow-hidden rounded-panel text-left align-top sm:my-8",
        SURFACE_FLOAT_MODAL_CLASS,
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
          isMobileSheet
            ? "overflow-hidden"
            : "flex min-h-dvh items-start justify-center overflow-x-hidden overflow-y-hidden p-4 [overflow-anchor:none] sm:p-6"
        )}
        initialFocus={panelRef}
        onClose={handleDialogClose}
      >
        <OverlayBackdrop
          isOpen={isOpen}
          isSheet={isMobileSheet}
          onClick={handleBackdropClose}
        />
        <div
          className={cn(
            "w-full",
            isMobileSheet
              ? "pointer-events-none fixed z-local flex flex-col items-stretch justify-end"
              : "relative z-local flex justify-center [overflow-anchor:none]"
          )}
          style={sheetFrameStyle}
        >
          <TransitionChild
            as={Fragment}
            enter={isMobileSheet ? T_PANEL_ENTER : T_MODAL_ENTER}
            leave={isMobileSheet ? T_PANEL_LEAVE : T_MODAL_LEAVE}
          >
            <DialogPanel
              className={cn(panelClassName, "outline-none")}
              onTouchMove={(event) => {
                if (!isMobileSheet) {
                  return;
                }
                event.stopPropagation();
              }}
              ref={panelRef}
              style={panelStyle}
              tabIndex={-1}
              translate="no"
            >
              {canDragDismiss ? (
                <SheetGrabber {...grabberTouchHandlers} />
              ) : isMobileSheet ? (
                <div aria-hidden className="h-2 shrink-0" />
              ) : null}
              <DialogTitle className="divider flex shrink-0 items-center justify-between px-4 py-2.5 md:px-5">
                <b translate="no">{title}</b>
                <button
                  aria-label={t("common.accessibility.close")}
                  className="inline-flex size-9 items-center justify-center rounded-full text-text-primary outline-hidden transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover sm:size-11"
                  onClick={(event) => {
                    event.stopPropagation();
                    onClose();
                  }}
                  type="button"
                >
                  <XMarkIcon aria-hidden className="size-icon-lg" />
                </button>
              </DialogTitle>
              <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain">
                <SoftErrorBoundary
                  fallback={
                    <div className="m-4 space-y-4 text-center md:m-5">
                      <p className="font-semibold">
                        {t("auth.errorBoundaryTitle")}
                      </p>
                      <p className="text-sm text-text-secondary">
                        {t("common.errors.somethingWentWrong")}
                      </p>
                      <div className="flex flex-col gap-2">
                        <Button
                          className="w-full"
                          onClick={() => setBoundaryKey((key) => key + 1)}
                          type="button"
                        >
                          {t("post.feePipeline.retryNow")}
                        </Button>
                        <Button
                          className="w-full"
                          onClick={onClose}
                          outline
                          type="button"
                        >
                          {t("auth.errorBoundaryClose")}
                        </Button>
                      </div>
                    </div>
                  }
                  key={boundaryKey}
                >
                  <DialogContent isShown={isShown}>{children}</DialogContent>
                </SoftErrorBoundary>
              </div>
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
};

export default memo(AuthShell);
