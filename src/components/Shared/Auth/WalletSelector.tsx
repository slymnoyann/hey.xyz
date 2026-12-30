import {
  ArrowTopRightOnSquareIcon,
  WalletIcon
} from "@heroicons/react/24/outline";
import type { FC } from "react";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import { Link } from "react-router";
import type { Connector } from "wagmi";
import { useAccount, useConnect, useDisconnect } from "wagmi";
import {
  preloadWeb3Provider,
  useWeb3Ready
} from "@/components/Common/Providers/DeferredWeb3Provider";
import Spinner from "@/components/Shared/UI/Spinner";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import getConnectorWalletDetails from "@/helpers/getWalletDetails";
import isUserRejectedError from "@/helpers/isUserRejectedError";
import { clearWalletAppLink } from "@/helpers/mobileWalletConnect";
import { isMobileWalletDevice } from "@/helpers/walletConnectionDevice";
import { useLocale } from "@/hooks/useLocale";
import useWalletChooserSurfaceStore from "@/store/non-persisted/wallet/useWalletChooserSurfaceStore";

const connectorSortRank = (connector: Connector): number => {
  if (connector.type === "injected") {
    return 0;
  }
  if (connector.id === "walletConnect") {
    return 1;
  }
  return 2;
};

const filterLoginConnectors = (
  connectors: readonly Connector[]
): Connector[] => {
  const allowed = connectors.filter(
    (c) => c.id === "walletConnect" || c.type === "injected"
  );

  const hasSpecificInjected = allowed.some(
    (c) => c.type === "injected" && c.id !== "injected"
  );

  const deduped = allowed.filter(
    (c) => !(hasSpecificInjected && c.id === "injected")
  );

  return deduped.toSorted((a, b) => {
    const diff = connectorSortRank(a) - connectorSortRank(b);
    if (diff !== 0) {
      return diff;
    }
    return a.name.localeCompare(b.name);
  });
};

const WalletSelectorReady: FC = () => {
  const { t } = useLocale();
  const [isWalletConnectReady, setIsWalletConnectReady] = useState(false);

  useLayoutEffect(() => {
    return useWalletChooserSurfaceStore.getState().attachWalletChooserSurface();
  }, []);

  useEffect(() => {
    let cancelled = false;

    void preloadWeb3Provider().then(() => {
      if (!cancelled) {
        setIsWalletConnectReady(true);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const { connectAsync, connectors, isPending, variables } = useConnect();
  const pendingConnector = variables?.connector;
  const pendingUid =
    pendingConnector && "uid" in pendingConnector ? pendingConnector.uid : null;
  const { disconnect } = useDisconnect();
  const { connector: activeConnector } = useAccount();

  const hasWalletConnectConnector = useMemo(
    () => connectors.some((connector) => connector.id === "walletConnect"),
    [connectors]
  );

  const hasInjectedConnector = useMemo(
    () => connectors.some((connector) => connector.type === "injected"),
    [connectors]
  );

  // Phone browsers have no injected wallet; the generic row could only fail.
  const isPhoneWithoutWallet =
    isMobileWalletDevice() && !("ethereum" in window);

  const visibleConnectors = useMemo(
    () =>
      filterLoginConnectors(connectors).filter(
        (connector) => !(isPhoneWithoutWallet && connector.id === "injected")
      ),
    [connectors, isPhoneWithoutWallet]
  );

  const handleConnect = async (connector: Connector) => {
    if (connector.id === "walletConnect") {
      clearWalletAppLink();
    }

    try {
      await connectAsync({ connector });
      try {
        umami.track("connect_wallet", { wallet: connector.id });
      } catch {
        //
      }
    } catch (error) {
      if (isUserRejectedError(error)) {
        return;
      }
      errorToast(error);
    }
  };

  if (
    !activeConnector?.id &&
    !hasInjectedConnector &&
    (!isWalletConnectReady || !hasWalletConnectConnector)
  ) {
    return (
      <div className="flex w-full justify-center py-6">
        <Spinner size="md" />
      </div>
    );
  }

  return activeConnector?.id ? (
    <div className="space-y-2.5">
      <button
        className="flex min-h-9 items-center space-x-1 text-sm underline sm:min-h-11"
        onClick={() => {
          try {
            umami.track("disconnect_wallet");
          } catch {
            //
          }
          disconnect?.();
        }}
        type="reset"
      >
        <WalletIcon className="size-icon-sm" />
        <div>{t("auth.changeWallet")}</div>
      </button>
    </div>
  ) : (
    <div className="block w-full space-y-3 text-left">
      <p className="text-sm text-text-secondary md:hidden">
        {t("auth.wallet.mobileGuide")}
      </p>
      {visibleConnectors.map((connector) => {
        const { logo, nameKey } = getConnectorWalletDetails(connector);
        const name =
          nameKey !== null
            ? t(nameKey)
            : connector.name?.trim() || t("auth.wallet.browser");
        return (
          <button
            className={cn(
              {
                "transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover":
                  connector.uid !== activeConnector?.uid
              },
              "flex w-full items-center justify-between space-x-2.5 overflow-hidden rounded-control border border-border-default px-4 py-3 outline-hidden"
            )}
            disabled={connector.uid === activeConnector?.uid || isPending}
            key={connector.uid}
            onClick={() => handleConnect(connector)}
            translate="no"
            type="button"
          >
            <span translate="no">{name}</span>
            {isPending && pendingUid === connector.uid ? (
              <Spinner size="sm" />
            ) : (
              <img
                alt=""
                className="size-6"
                draggable={false}
                height={24}
                src={logo}
                width={24}
              />
            )}
          </button>
        );
      })}
      {isPhoneWithoutWallet ? (
        <a
          className={cn(
            "flex w-full items-center justify-between space-x-2.5 overflow-hidden rounded-control border border-border-default px-4 py-3 outline-hidden transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover"
          )}
          href={`https://metamask.app.link/dapp/${window.location.host}${window.location.pathname}`}
          rel="noopener noreferrer"
          target="_blank"
        >
          <span translate="no">{t("auth.wallet.metaMaskBrowser")}</span>
          <ArrowTopRightOnSquareIcon
            aria-hidden
            className="size-icon-lg shrink-0 text-text-secondary"
          />
        </a>
      ) : null}
      <div className="linkify text-sm text-text-secondary">
        {t("auth.walletTermsPrefix")}{" "}
        <Link rel="noopener noreferrer" target="_blank" to="/terms">
          {t("footer.terms")}
        </Link>{" "}
        {t("common.conjunction.and")}{" "}
        <Link rel="noopener noreferrer" target="_blank" to="/privacy">
          {t("footer.privacy")}
        </Link>
        .
      </div>
    </div>
  );
};

const WalletSelector: FC = () => {
  const isWeb3Ready = useWeb3Ready();

  useEffect(() => {
    void preloadWeb3Provider();
  }, []);

  if (!isWeb3Ready) {
    return (
      <div className="flex w-full justify-center py-6">
        <Spinner size="md" />
      </div>
    );
  }

  return <WalletSelectorReady />;
};

export default WalletSelector;
