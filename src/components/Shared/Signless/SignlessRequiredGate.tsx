import { CheckCircleIcon, WalletIcon } from "@heroicons/react/24/outline";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import type { Address } from "viem";
import { useAccount, useConfig } from "wagmi";
import { reconnect } from "wagmi/actions";
import WalletSelector from "@/components/Shared/Auth/WalletSelector";
import Loader from "@/components/Shared/Loader";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import Modal from "@/components/Shared/UI/Modal";
import cn from "@/helpers/cn";
import { endHeySession } from "@/helpers/endHeySession";
import { getOrCreateSignlessSession } from "@/helpers/signless/signlessSessionStore";
import syncSignlessSessionAfterAuth from "@/helpers/signless/syncSignlessSessionAfterAuth";
import { isMobileWalletDevice } from "@/helpers/walletConnectionDevice";
import useEnableSignless, {
  type EnableSignlessPhase
} from "@/hooks/useEnableSignless";
import useIsMobileViewport from "@/hooks/useIsMobileViewport";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";

type GatePhase = "idle" | "success";

const ENABLING_COPY: Record<
  Exclude<EnableSignlessPhase, "idle">,
  {
    descriptionKey: TranslationKey;
    messageKey: TranslationKey;
    titleKey: TranslationKey;
  }
> = {
  confirming: {
    descriptionKey: "settings.signlessPage.gateSignStepConfirmingDescription",
    messageKey: "settings.signlessPage.gateSignStepConfirming",
    titleKey: "settings.signlessPage.gateSignStepConfirmingTitle"
  },
  finishing: {
    descriptionKey: "settings.signlessPage.gateSignStepFinishingDescription",
    messageKey: "settings.signlessPage.gateSignStepFinishing",
    titleKey: "settings.signlessPage.gateSignStepFinishingTitle"
  },
  indexing: {
    descriptionKey: "settings.signlessPage.gateSignStepIndexingDescription",
    messageKey: "settings.signlessPage.gateSignStepIndexing",
    titleKey: "settings.signlessPage.gateSignStepIndexingTitle"
  },
  preparing: {
    descriptionKey: "settings.signlessPage.gateSignStepPreparingDescription",
    messageKey: "settings.signlessPage.gateSignStepPreparing",
    titleKey: "settings.signlessPage.gateSignStepPreparingTitle"
  },
  signing: {
    descriptionKey: "settings.signlessPage.gateSignStepWaitingDescription",
    messageKey: "settings.signlessPage.gateSignStepWaiting",
    titleKey: "settings.signlessPage.gateSignStepWaitingTitle"
  }
};

interface SignlessRequiredGateProps {
  accountAddress: Address;
  canEnableSignless: boolean;
  isRepairMode?: boolean;
  /**
   * Shown as a dialog over the page when an action needs silent posting; the
   * reader can decline and sign that action with the wallet instead.
   */
  onDismiss?: () => void;
  onEnabled: () => void;
}

const SignlessRequiredGate = ({
  accountAddress,
  canEnableSignless,
  isRepairMode = false,
  onDismiss,
  onEnabled
}: SignlessRequiredGateProps) => {
  const isDialog = Boolean(onDismiss);
  const { t } = useLocale();
  const config = useConfig();
  const { isConnected } = useAccount();
  const isMobileViewport = useIsMobileViewport();
  const [phase, setPhase] = useState<GatePhase>("idle");
  const [isReconnecting, setIsReconnecting] = useState(false);

  const handleCompleted = () => {
    setPhase("success");
    onEnabled();
  };

  const { enableSignless, enablingPhase, isEnabling } = useEnableSignless({
    accountAddress,
    isRepairMode,
    onCompleted: handleCompleted
  });

  useEffect(() => {
    void getOrCreateSignlessSession(accountAddress);
    void syncSignlessSessionAfterAuth(accountAddress);
  }, [accountAddress]);

  const handleRetryWalletConnection = useCallback(async () => {
    setIsReconnecting(true);

    try {
      await reconnect(config);
    } catch {
      //
    } finally {
      setIsReconnecting(false);
    }
  }, [config]);

  useEffect(() => {
    if (!canEnableSignless || (!isMobileViewport && !isMobileWalletDevice())) {
      return;
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState !== "visible") {
        return;
      }

      void reconnect(config).catch(() => {});
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [canEnableSignless, config, isMobileViewport]);

  const handleSignOut = () => {
    endHeySession();
  };

  const handleEnable = () => {
    void enableSignless();
  };

  const titleKey = isRepairMode
    ? "settings.signlessPage.gateSignStepTitle"
    : isDialog
      ? "settings.signlessPage.bannerTitle"
      : "settings.signlessPage.gateTitle";

  const descriptionKey = canEnableSignless
    ? isRepairMode
      ? "settings.signlessPage.gateSignStepDescription"
      : isDialog
        ? "settings.signlessPage.bannerDescription"
        : "settings.signlessPage.gateDescription"
    : "settings.signlessPage.gateOwnerRequired";

  const Heading = isDialog ? "h2" : "h1";

  const frame = (className: string, children: ReactNode) =>
    isDialog ? (
      <Modal onClose={isEnabling ? undefined : onDismiss} show>
        <div className={cn("p-6", className)}>{children}</div>
      </Modal>
    ) : (
      <div className="fixed inset-0 z-toast flex items-center justify-center bg-surface-canvas p-4">
        <Card className="w-full max-w-md p-8 shadow-elevated" variant="panel">
          <div className={className}>{children}</div>
        </Card>
      </div>
    );

  const actionKey = isRepairMode
    ? "settings.signlessPage.gateSignAction"
    : "settings.signlessPage.enableAction";

  const needsWalletConnection = canEnableSignless && !isConnected;

  if (phase === "success") {
    return frame(
      "flex flex-col items-center gap-4 text-center",
      <>
        <CheckCircleIcon
          aria-hidden="true"
          className="size-icon-hero text-success-text"
        />
        <div className="space-y-1">
          <Heading className="font-semibold text-base text-text-primary">
            {t("settings.signlessPage.gateSignStepDone")}
          </Heading>
          <p className="text-sm text-text-secondary">
            {t("settings.signlessPage.gateAutoContinue")}
          </p>
        </div>
        <Loader
          message={t("settings.signlessPage.gateSignStepContinuing")}
          small
        />
      </>
    );
  }

  if (isEnabling && enablingPhase !== "idle") {
    const enablingCopy = ENABLING_COPY[enablingPhase];

    return frame(
      "flex flex-col items-center gap-4 text-center",
      <>
        <WalletIcon
          aria-hidden="true"
          className="size-icon-hero text-brand-500"
        />
        <div className="space-y-1">
          <Heading className="font-semibold text-base text-text-primary">
            {t(enablingCopy.titleKey)}
          </Heading>
          <p className="text-sm text-text-secondary">
            {t(enablingCopy.descriptionKey)}
          </p>
        </div>
        <Loader message={t(enablingCopy.messageKey)} small />
      </>
    );
  }

  return frame(
    "flex flex-col items-center gap-5 text-center",
    <>
      <WalletIcon
        aria-hidden="true"
        className="size-icon-hero text-brand-500"
      />
      <div className="space-y-2">
        <Heading className="font-semibold text-base text-text-primary">
          {t(titleKey)}
        </Heading>
        <p className="text-sm text-text-secondary leading-relaxed">
          {t(descriptionKey)}
        </p>
        {needsWalletConnection ? (
          <p className="text-warning-text text-xs leading-relaxed">
            {t("settings.signlessPage.gateWalletReconnectDescription")}
          </p>
        ) : null}
      </div>
      {needsWalletConnection ? (
        <div className="w-full space-y-3 text-left">
          <WalletSelector />
          <Button
            aria-label={t("settings.signlessPage.gateWalletReconnectAction")}
            className="w-full"
            disabled={isReconnecting}
            loading={isReconnecting}
            onClick={() => {
              void handleRetryWalletConnection();
            }}
            outline
          >
            {t("settings.signlessPage.gateWalletReconnectAction")}
          </Button>
        </div>
      ) : null}
      {canEnableSignless && isConnected ? (
        <Button
          aria-label={t(actionKey)}
          className="w-full"
          onClick={handleEnable}
        >
          {t(actionKey)}
        </Button>
      ) : null}
      {isDialog ? (
        <button
          className="text-sm text-text-secondary underline underline-offset-2 transition-colors duration-150 ease-standard hover:text-text-primary"
          onClick={onDismiss}
          type="button"
        >
          {t("settings.signlessPage.dismissAction")}
        </button>
      ) : (
        <button
          aria-label={t("settings.signlessPage.signOutAction")}
          className="text-sm text-text-secondary underline underline-offset-2 transition-colors duration-150 ease-standard hover:text-text-primary"
          onClick={handleSignOut}
          type="button"
        >
          {t("settings.signlessPage.signOutAction")}
        </button>
      )}
    </>
  );
};

export default SignlessRequiredGate;
