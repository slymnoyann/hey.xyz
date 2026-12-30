import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild
} from "@headlessui/react";
import type { CSSProperties, ReactNode } from "react";
import { Fragment, memo } from "react";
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
import { H4 } from "./Typography";

interface AlertProps {
  cancelText?: string;
  children?: ReactNode;
  confirmText?: string;
  description: ReactNode;
  confirmOnEnd?: boolean;
  destructive?: boolean;
  /** A quieter third choice under the two buttons. */
  footer?: ReactNode;
  isPerformingAction?: boolean;
  onClose: () => void;
  onConfirm?: () => void;
  show: boolean;
  title: ReactNode;
}

const Alert = (props: AlertProps) => {
  const { t } = useLocale();
  const isActionSheet = useMediaQuery(COMPACT_COMPOSER_MAX_WIDTH_QUERY);
  const { dialogProps, isClosing, isOpen, isShown, transitionProps } =
    useDialogLeave(props.show);
  const {
    cancelText,
    children,
    confirmOnEnd = false,
    confirmText,
    description,
    destructive = false,
    footer,
    isPerformingAction = false,
    onClose,
    onConfirm,
    title
  } = useLastShown(isShown, props);
  const resolvedCancelText = cancelText ?? t("settings.common.cancel");
  const viewportFrame = useVisualViewportFrame(isShown && isActionSheet);
  const { grabberTouchHandlers, isDragging, panelDragStyle } =
    useSheetDragDismiss({
      enabled: isActionSheet && isShown && !isPerformingAction,
      onDismiss: onClose
    });
  useCloseOnRouteChange(isShown, onClose);

  const panelMaxHeight = isActionSheet
    ? getSheetPanelMaxHeight(viewportFrame)
    : undefined;

  const sheetFrameStyle = isActionSheet
    ? getSheetViewportFrameStyle(viewportFrame)
    : undefined;

  const panelStyle = {
    maxHeight: panelMaxHeight,
    ...panelDragStyle,
    transition: isDragging ? "none" : undefined
  } satisfies CSSProperties;

  const confirmButton = onConfirm ? (
    <Button
      className={cn(
        "min-w-0 flex-1",
        destructive &&
          "!border-brand-600 !bg-brand-600 hover:!bg-brand-700 hover:!border-brand-700 text-white"
      )}
      disabled={isPerformingAction}
      loading={isPerformingAction}
      onClick={() => onConfirm()}
      size="lg"
    >
      {confirmText}
    </Button>
  ) : null;
  const cancelButton = (
    <Button
      className={onConfirm ? "min-w-0 flex-1" : "w-full"}
      disabled={isPerformingAction}
      onClick={onClose}
      outline
      size="lg"
    >
      {resolvedCancelText}
    </Button>
  );
  const actions = (
    <div className={onConfirm ? "flex flex-row gap-3" : "space-y-3"}>
      {confirmOnEnd ? (
        <>
          {cancelButton}
          {confirmButton}
        </>
      ) : (
        <>
          {confirmButton}
          {cancelButton}
        </>
      )}
    </div>
  );

  if (isActionSheet) {
    return (
      <Transition as={Fragment} {...transitionProps}>
        <Dialog
          {...dialogProps}
          as="div"
          className="fixed inset-0 z-alert overflow-hidden overscroll-contain"
          onClose={() => {
            if (!isPerformingAction) {
              onClose();
            }
          }}
        >
          <OverlayBackdrop isOpen={isOpen} isSheet />
          <div
            className="pointer-events-none fixed z-local flex w-full flex-col items-stretch justify-end"
            style={sheetFrameStyle}
          >
            <TransitionChild
              as={Fragment}
              enter={T_PANEL_ENTER}
              leave={T_PANEL_LEAVE}
            >
              <DialogPanel
                className={cn(
                  "t-panel-slide w-full space-y-5 rounded-t-panel border-border-default border-t p-5 pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] text-left shadow-elevated",
                  SURFACE_FLOAT_MODAL_CLASS,
                  isOpen && "is-open"
                )}
                style={panelStyle}
              >
                <SheetGrabber {...grabberTouchHandlers} />
                <DialogTitle as="div" className="space-y-2">
                  <H4 className="tracking-tight">{title}</H4>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {description}
                  </p>
                </DialogTitle>
                <div>
                  <DialogContent isShown={isShown}>{children}</DialogContent>
                </div>
                <div className="space-y-2">
                  {actions}
                  {footer}
                </div>
              </DialogPanel>
            </TransitionChild>
          </div>
        </Dialog>
      </Transition>
    );
  }

  return (
    <Transition as={Fragment} {...transitionProps}>
      <Dialog
        {...dialogProps}
        as="div"
        className="fixed inset-0 z-alert overflow-y-auto overscroll-contain"
        onClose={() => onClose?.()}
      >
        <div className="flex min-h-dvh items-center justify-center p-4 text-center sm:block sm:p-0">
          <span className="hidden sm:inline-block sm:h-dvh sm:align-middle" />
          <OverlayBackdrop isOpen={isOpen} isSheet={false} />
          <TransitionChild
            as={Fragment}
            enter={T_MODAL_ENTER}
            leave={T_MODAL_LEAVE}
          >
            <DialogPanel
              className={cn(
                "t-modal inline-block w-full space-y-6 rounded-panel border border-border-default p-5 text-left align-bottom shadow-elevated sm:max-w-sm sm:align-middle",
                SURFACE_FLOAT_MODAL_CLASS,
                isOpen && "is-open",
                isClosing && "is-closing"
              )}
            >
              <DialogTitle as="div" className="space-y-2">
                <H4 className="tracking-tight">{title}</H4>
                <p className="text-sm text-text-secondary leading-relaxed">
                  {description}
                </p>
              </DialogTitle>
              <div>
                <DialogContent isShown={isShown}>{children}</DialogContent>
              </div>
              {actions}
            </DialogPanel>
          </TransitionChild>
        </div>
      </Dialog>
    </Transition>
  );
};

export default memo(Alert);
