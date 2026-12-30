import {
  Description,
  Dialog,
  DialogBackdrop,
  DialogPanel,
  DialogTitle
} from "@headlessui/react";
import { useRef } from "react";
import Button from "@/components/Shared/UI/Button";
import Spinner from "@/components/Shared/UI/Spinner";
import cn from "@/helpers/cn";
import { OVERLAY_BACKDROP_CLASS } from "@/helpers/designSystem";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { openWalletApp } from "@/helpers/mobileWalletConnect";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import useWalletRequestStore from "@/store/non-persisted/wallet/useWalletRequestStore";

/** A tap beside the sheet must not cancel a request the wallet is showing. */
const ignoreClose = (): void => {};

const WalletRequestSheet = () => {
  const { t } = useLocale();
  const request = useWalletRequestStore((state) => state.request);
  const panelRef = useRef<HTMLDivElement>(null);
  const name = request?.walletName || t("auth.wallet.walletApp");
  const openUrl = request?.openUrl ?? null;

  return (
    <Dialog
      className="relative z-alert"
      initialFocus={panelRef}
      onClose={ignoreClose}
      open={Boolean(request)}
    >
      <DialogBackdrop className={cn("fixed inset-0", OVERLAY_BACKDROP_CLASS)} />
      <div className="pointer-events-none fixed inset-x-4 bottom-[max(1.25rem,env(safe-area-inset-bottom,0px))] flex justify-center">
        <DialogPanel
          className="pointer-events-auto flex w-full max-w-sm flex-col items-center rounded-panel bg-surface-raised px-7 pt-7 pb-4 text-center shadow-elevated outline-none"
          ref={panelRef}
          tabIndex={-1}
        >
          <Spinner size="md" />
          <DialogTitle className="mt-4 text-balance font-bold text-2xl text-text-primary leading-tight">
            {openUrl
              ? formatTranslation(t("auth.wallet.confirmTitle"), { name })
              : t("auth.wallet.sendingTitle")}
          </DialogTitle>
          <Description className="mt-2 text-balance text-sm text-text-secondary">
            {t("auth.wallet.confirmBody")}
          </Description>
          {openUrl ? (
            <Button
              className="mt-6 w-full"
              onClick={() => openWalletApp(openUrl)}
              size="lg"
            >
              {formatTranslation(t("auth.wallet.openApp"), { name })}
            </Button>
          ) : null}
          <button
            className={cn(
              "mt-1 inline-flex min-h-11 w-full items-center justify-center rounded-full font-semibold text-sm text-text-secondary outline-none transition-colors duration-150 ease-standard hover:text-text-primary",
              FOCUS_RING_CLASS
            )}
            onClick={() => request?.cancel()}
            type="button"
          >
            {t("auth.wallet.cancelRequest")}
          </button>
        </DialogPanel>
      </div>
    </Dialog>
  );
};

export default WalletRequestSheet;
