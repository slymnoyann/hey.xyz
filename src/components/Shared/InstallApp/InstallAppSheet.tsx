import {
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle
} from "@headlessui/react";
import {
  ArrowUpOnSquareIcon,
  EllipsisVerticalIcon,
  PlusIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import {
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState
} from "react";
import Button from "@/components/Shared/UI/Button";
import SheetGrabber from "@/components/Shared/UI/SheetGrabber";
import cn from "@/helpers/cn";
import { OVERLAY_BACKDROP_CLASS } from "@/helpers/designSystem";
import { hapticSelection, hapticSuccess } from "@/helpers/haptics";
import {
  type InstallMethod,
  promptNativeInstall,
  rememberInstallDismissed
} from "@/helpers/installPrompt";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import useCloseOnRouteChange from "@/hooks/useCloseOnRouteChange";
import useFreezeBackgroundScroll from "@/hooks/useFreezeBackgroundScroll";
import { useLocale } from "@/hooks/useLocale";
import useSheetDragDismiss from "@/hooks/useSheetDragDismiss";
import { InstallAppBrowserArt, InstallAppDockArt } from "./InstallAppArt";

/** The iOS sheet curve: quick start, long soft landing. */
const SHEET_EASE = "cubic-bezier(0.32,0.72,0,1)";

/** Each step slides in a little from the side it comes from. */
const STEP_CLASS =
  "transition-[opacity,translate] duration-200 ease-standard motion-reduce:transition-none starting:translate-x-4 starting:opacity-0";

const Instruction = ({
  children,
  icon
}: {
  children: ReactNode;
  icon: ReactNode;
}) => (
  <li className="flex items-center gap-3">
    <span
      aria-hidden
      className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-inset text-text-primary"
    >
      {icon}
    </span>
    <span className="min-w-0 text-sm text-text-primary leading-snug">
      {children}
    </span>
  </li>
);

const InstallAppSheet = ({ method }: { method: InstallMethod }) => {
  const { t } = useLocale();
  const panelRef = useRef<HTMLDivElement>(null);
  const heightRef = useRef(0);
  const [open, setOpen] = useState(false);
  const [showSteps, setShowSteps] = useState(false);

  const handleClose = () => {
    rememberInstallDismissed();
    setOpen(false);
  };

  // Headless UI plays the enter animation only for a dialog that was closed.
  useEffect(() => setOpen(true), []);

  useFreezeBackgroundScroll(open);
  useCloseOnRouteChange(open, handleClose);

  const { grabberTouchHandlers, isDragging, panelDragStyle } =
    useSheetDragDismiss({ enabled: open, onDismiss: handleClose });

  // The second step is taller: grow into it instead of jumping.
  useLayoutEffect(() => {
    const panel = panelRef.current;

    if (!(panel && showSteps && heightRef.current)) {
      return;
    }

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    panel.animate(
      [
        { height: `${heightRef.current}px` },
        { height: `${panel.offsetHeight}px` }
      ],
      { duration: 300, easing: SHEET_EASE }
    );
  }, [showSteps]);

  const handleInstall = async () => {
    hapticSelection();

    if (method !== "native") {
      heightRef.current = panelRef.current?.offsetHeight ?? 0;
      setShowSteps(true);
      return;
    }

    const accepted = await promptNativeInstall().catch(() => false);

    if (accepted) {
      hapticSuccess();
    }

    handleClose();
  };

  const steps = method !== "native" && showSteps ? method : null;

  return (
    <Dialog
      className="relative z-modal"
      initialFocus={panelRef}
      onClose={handleClose}
      open={open}
      transition
    >
      <DialogBackdrop
        className={cn(
          "fixed inset-0 transition-opacity duration-300 data-closed:opacity-0 motion-reduce:transition-none",
          OVERLAY_BACKDROP_CLASS
        )}
        transition
      />
      <div className="pointer-events-none fixed inset-x-4 bottom-[max(1.25rem,env(safe-area-inset-bottom,0px))] flex justify-center">
        <DialogPanel
          className="prompt-sheet pointer-events-auto relative max-h-[calc(100dvh-2.5rem)] w-full max-w-sm overflow-y-auto overflow-x-hidden overscroll-contain rounded-panel bg-surface-raised px-7 pb-7 shadow-elevated outline-none"
          ref={panelRef}
          style={{
            ...panelDragStyle,
            transition: isDragging ? "none" : undefined
          }}
          tabIndex={-1}
          transition
        >
          <div className="touch-none" {...grabberTouchHandlers}>
            <SheetGrabber
              className={cn(
                "absolute inset-x-0 top-0 z-local",
                !steps && "[&>span]:bg-white/40"
              )}
            />
            <div className={STEP_CLASS} key={steps ? "steps-art" : "offer-art"}>
              {steps ? (
                <InstallAppBrowserArt
                  label={t("installApp.stepsTitle")}
                  method={steps}
                />
              ) : (
                <InstallAppDockArt />
              )}
            </div>
          </div>
          <button
            aria-label={t("common.accessibility.close")}
            className={cn(
              "absolute top-3 right-3 z-local inline-flex size-11 items-center justify-center rounded-full",
              FOCUS_RING_CLASS
            )}
            onClick={handleClose}
            type="button"
          >
            <span className="flex size-9 items-center justify-center rounded-full bg-surface-raised text-text-secondary shadow-elevated">
              <XMarkIcon aria-hidden className="size-icon-lg" />
            </span>
          </button>
          <div className={STEP_CLASS} key={steps ? "steps" : "offer"}>
            <DialogTitle className="mt-6 text-balance font-bold text-2xl text-text-primary leading-tight tracking-tight">
              {t(steps ? "installApp.stepsTitle" : "installApp.title")}
            </DialogTitle>
            <p className="mt-2 text-sm text-text-secondary">
              {t(steps ? "installApp.stepsSubtitle" : "installApp.subtitle")}
            </p>
            {steps ? (
              <ol className="mt-5 space-y-4">
                <Instruction
                  icon={
                    steps === "share" ? (
                      <ArrowUpOnSquareIcon className="size-icon-lg" />
                    ) : (
                      <EllipsisVerticalIcon className="size-icon-lg" />
                    )
                  }
                >
                  {t(
                    steps === "share"
                      ? "installApp.stepShare"
                      : "installApp.stepMenu"
                  )}
                </Instruction>
                <Instruction icon={<PlusIcon className="size-icon-lg" />}>
                  {t("installApp.stepAdd")}
                </Instruction>
              </ol>
            ) : null}
            <Button
              className="mt-6 w-full"
              onClick={
                steps
                  ? handleClose
                  : () => {
                      void handleInstall();
                    }
              }
              size="lg"
            >
              {t(steps ? "installApp.gotIt" : "installApp.action")}
            </Button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
};

export default InstallAppSheet;
