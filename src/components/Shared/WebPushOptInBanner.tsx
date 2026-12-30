import {
  Description,
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle
} from "@headlessui/react";
import { useEffect, useRef, useState } from "react";
import Button from "@/components/Shared/UI/Button";
import SheetGrabber from "@/components/Shared/UI/SheetGrabber";
import WebPushArt from "@/components/Shared/WebPushArt";
import cn from "@/helpers/cn";
import { OVERLAY_BACKDROP_CLASS } from "@/helpers/designSystem";
import { hapticSelection, hapticSuccess } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { isWebPushConfigured } from "@/helpers/push/firebaseConfig";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import useFreezeBackgroundScroll from "@/hooks/useFreezeBackgroundScroll";
import { useLocale } from "@/hooks/useLocale";
import useSheetDragDismiss from "@/hooks/useSheetDragDismiss";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { useWebPushStore } from "@/store/persisted/useWebPushStore";

const emptyPushState = {
  enabled: false,
  fcmToken: null as string | null,
  lastLanguage: null as string | null,
  promptSnoozedUntil: null as number | null
};

const WebPushOptInBanner = () => {
  const { locale, t } = useLocale();
  const { currentAccount } = useAccountStore();
  const accountAddress = currentAccount?.address;
  const accountKey = accountAddress?.toLowerCase();
  const { byAccount, snoozePrompt } = useWebPushStore();
  const pushState = accountKey
    ? (byAccount[accountKey] ?? emptyPushState)
    : emptyPushState;
  const isSnoozed =
    typeof pushState.promptSnoozedUntil === "number" &&
    pushState.promptSnoozedUntil > Date.now();
  const [canShow, setCanShow] = useState(false);
  const [isEnabling, setIsEnabling] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [pinnedAccountKey, setPinnedAccountKey] = useState<string | null>(null);
  const [dismissedAccountKey, setDismissedAccountKey] = useState<string | null>(
    null
  );
  const panelRef = useRef<HTMLDivElement>(null);
  const isPinnedOpen = Boolean(accountKey) && pinnedAccountKey === accountKey;
  const isDismissed = Boolean(accountKey) && dismissedAccountKey === accountKey;

  useEffect(() => {
    if (!accountAddress || !isWebPushConfigured()) {
      setCanShow(false);
      return;
    }

    const cancelled = false;

    return scheduleIdle(
      () => {
        void (async () => {
          const { getNotificationPermission, isWebPushSupported } =
            await import("@/helpers/push/webPushMessaging");
          const supported = await isWebPushSupported();
          if (cancelled) {
            return;
          }

          setIsSupported(supported);
          setPermissionDenied(getNotificationPermission() === "denied");
          setCanShow(true);
        })();
      },
      { timeoutMs: 3500 }
    );
  }, [accountAddress]);

  const canOffer =
    canShow &&
    Boolean(accountAddress) &&
    isSupported &&
    !pushState.enabled &&
    !permissionDenied &&
    !isDismissed &&
    (!isSnoozed || isPinnedOpen);

  useEffect(() => {
    if (!canOffer || !accountKey || isPinnedOpen) {
      return;
    }

    setPinnedAccountKey(accountKey);
    snoozePrompt(accountKey);
  }, [accountKey, canOffer, isPinnedOpen, snoozePrompt]);

  const handleSnooze = () => {
    hapticSelection();

    if (accountKey) {
      setDismissedAccountKey(accountKey);
      snoozePrompt(accountKey);
    }
  };

  const { grabberTouchHandlers, isDragging, panelDragStyle } =
    useSheetDragDismiss({ enabled: canOffer, onDismiss: handleSnooze });

  useFreezeBackgroundScroll(canOffer);

  if (!accountAddress || !accountKey) {
    return null;
  }

  const handleEnable = async () => {
    hapticSelection();
    setIsEnabling(true);
    const { enableWebPushForAccount } = await import(
      "@/helpers/push/webPushController"
    );
    const result = await enableWebPushForAccount(accountAddress, locale);

    if (result === "granted") {
      hapticSuccess();
    } else if (result === "denied") {
      setPermissionDenied(true);
    }

    setIsEnabling(false);
  };

  return (
    <Dialog
      className="relative z-modal"
      initialFocus={panelRef}
      onClose={handleSnooze}
      open={canOffer}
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
          className="prompt-sheet pointer-events-auto relative max-h-[calc(100dvh-2.5rem)] w-full max-w-sm overflow-y-auto overflow-x-hidden overscroll-contain rounded-panel bg-surface-raised shadow-elevated outline-none"
          ref={panelRef}
          style={{
            ...panelDragStyle,
            transition: isDragging ? "none" : undefined
          }}
          tabIndex={-1}
          transition
        >
          <div className="relative touch-none" {...grabberTouchHandlers}>
            <SheetGrabber className="absolute inset-x-0 top-0 md:hidden" />
            <WebPushArt />
            {/* The phone fades into the card instead of ending on a hard edge. */}
            <div
              aria-hidden
              className="absolute inset-x-0 bottom-0 h-20 bg-linear-to-t from-surface-raised to-transparent"
            />
          </div>
          <div className="px-7 pb-4 text-center">
            <DialogTitle className="mt-4 text-balance font-bold text-2xl text-text-primary leading-tight tracking-tight">
              {t("webPush.promptTitle")}
            </DialogTitle>
            <Description className="mt-2 text-balance text-sm text-text-secondary">
              {t("webPush.promptBody")}
            </Description>
            <Button
              className="mt-6 w-full"
              disabled={isEnabling}
              loading={isEnabling}
              onClick={() => {
                void handleEnable();
              }}
              size="lg"
            >
              {isEnabling ? t("webPush.enabling") : t("webPush.enable")}
            </Button>
            <button
              className={cn(
                "mt-1 inline-flex min-h-11 w-full items-center justify-center rounded-full font-semibold text-sm text-text-secondary outline-none transition-colors duration-150 ease-standard hover:text-text-primary disabled:pointer-events-none disabled:opacity-50",
                FOCUS_RING_CLASS
              )}
              disabled={isEnabling}
              onClick={handleSnooze}
              type="button"
            >
              {t("webPush.notNow")}
            </button>
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
};

export default WebPushOptInBanner;
