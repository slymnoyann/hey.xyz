import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useParams, useSearchParams } from "react-router";
import type { Address } from "viem";
import { PROFILE_SHELL_CLASS } from "@/components/Account/profileLayout";
import {
  preloadWeb3Provider,
  useWeb3Ready
} from "@/components/Common/Providers/DeferredWeb3Provider";
import BackButton from "@/components/Shared/BackButton";
import MobileScrollLinkedPageHeader from "@/components/Shared/MobileScrollLinkedPageHeader";
import PageLayoutFeed from "@/components/Shared/PageLayoutFeed";
import Button from "@/components/Shared/UI/Button";
import { useOptionalMainColumnScrollRef } from "@/context/MainColumnScrollRefContext";
import { openingPair } from "@/helpers/bridge/assets";
import { readBridgeLink, withoutBridgeLink } from "@/helpers/bridge/link";
import cn from "@/helpers/cn";
import { findBridgeNetwork } from "@/helpers/lifi/bridgePage";
import { scrollMainColumnToTop } from "@/helpers/scrollMainColumnToTop";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useSwitchAccountModalStore } from "@/store/non-persisted/modal/useSwitchAccountModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import BridgeFacts from "./BridgeFacts";
import BridgePanel from "./BridgePanel";
import type { BridgeWalletState } from "./BridgeWallet";

const BridgeWallet = lazy(() => import("./BridgeWallet"));

const Bridge = () => {
  const { t } = useLocale();
  const { network } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const page = network ? findBridgeNetwork(network) : null;
  const unknownNetwork = Boolean(network) && !page;
  const networkSlug = page?.slug ?? null;
  const needsBaseEth =
    networkSlug === "base" && searchParams.get("token") === "eth";
  const readRequest = () => ({
    link: readBridgeLink(searchParams, openingPair(networkSlug, needsBaseEth)),
    transferId: searchParams.get("transfer")
  });
  /**
   * What the address asks for is asked once. It is taken out of the address
   * again, so a reload, or coming back tomorrow, starts with an empty form
   * rather than silently aiming at last time's recipient.
   */
  const [request, setRequest] = useState(() => ({ ...readRequest(), turn: 0 }));
  const isFirstReadRef = useRef(true);
  useEffect(() => {
    const asked = readRequest();
    const isFirst = isFirstReadRef.current;
    isFirstReadRef.current = false;

    if (!(asked.link || asked.transferId)) {
      return;
    }

    // Another link, opened with the page still on screen: a form of its own.
    if (!isFirst) {
      setRequest(({ turn }) => ({ ...asked, turn: turn + 1 }));
    }

    const rest = withoutBridgeLink(searchParams);
    rest.delete("transfer");
    setSearchParams(rest, { replace: true });
  }, [searchParams, setSearchParams]);
  const { currentAccount } = useAccountStore();
  const { setShow: setShowSwitchAccountModal } = useSwitchAccountModalStore();
  const web3Ready = useWeb3Ready();
  const mainColumnScrollRef = useOptionalMainColumnScrollRef();
  const title = unknownNetwork
    ? t("lifi.networkNotFoundTitle")
    : page
      ? formatTranslation(t("lifi.networkPageTitle"), { name: page.name })
      : t("lifi.indexPageTitle");
  const description = unknownNetwork
    ? t("lifi.networkNotFoundDescription")
    : page?.slug === "base"
      ? t("lifi.basePageDescription")
      : page
        ? formatTranslation(t("lifi.networkPageDescription"), {
            name: page.name,
            symbol: page.nativeSymbol
          })
        : t("lifi.indexPageDescription");

  useEffect(() => {
    void preloadWeb3Provider();
  }, []);

  const handleTitleClick = useCallback(() => {
    scrollMainColumnToTop(mainColumnScrollRef?.current ?? null);
  }, [mainColumnScrollRef]);

  const needsOwner = Boolean(currentAccount && !currentAccount.owner);
  const [headerSlot, setHeaderSlot] = useState<HTMLElement | null>(null);
  const headerEnd = useMemo(
    () => <div className="h-11 w-22 shrink-0" ref={setHeaderSlot} />,
    []
  );
  const [status, setStatus] = useState<string | null>(null);
  const [stepBack, setStepBack] = useState<(() => void) | null>(null);
  const handleStepBackChange = useCallback(
    (next: (() => void) | null) => setStepBack(() => next),
    []
  );
  // A visitor has no wallet to wait for.
  const [wallet, setWallet] = useState<BridgeWalletState>(() => ({
    address: null,
    isWaiting: Boolean(currentAccount)
  }));

  return (
    <PageLayoutFeed
      canonicalPath={page ? `/bridge/${page.slug}` : "/bridge"}
      description={description}
      noIndex={unknownNetwork}
      title={status ? `${status} · ${title}` : title}
    >
      <MobileScrollLinkedPageHeader
        flatTop
        icon={<BackButton onBack={stepBack ?? undefined} />}
        onTitleClick={handleTitleClick}
        title={
          page
            ? formatTranslation(t("lifi.networkHeading"), { name: page.name })
            : t("lifi.pageTitle")
        }
        titleAs="h1"
        titleClickAriaLabel={t("post.page.scrollToTop")}
        titleEnd={needsOwner ? undefined : headerEnd}
      />
      <div className={PROFILE_SHELL_CLASS}>
        <div
          className={cn(
            "space-y-4 p-4 sm:space-y-5 sm:p-5",
            // The bridge docks its button above the phone nav: the page end
            // (not the form card) leaves room so the last section scrolls clear.
            !needsOwner && "max-md:pb-24"
          )}
        >
          {needsOwner ? (
            <div className={cn(SURFACE_WELL_FRAMED_CLASS, "space-y-3 p-4")}>
              <p className="font-semibold text-sm text-text-primary">
                {t("lifi.ownerRequiredTitle")}
              </p>
              <p className="text-sm text-text-secondary">
                {t("lifi.ownerRequired")}
              </p>
              <Button
                onClick={() => setShowSwitchAccountModal(true)}
                size="sm"
                type="button"
              >
                {t("lifi.switchAccount")}
              </Button>
            </div>
          ) : (
            <>
              {/* The form does not wait for the wallet code: whoever is quick
                  has typed an amount before it is there. */}
              {web3Ready ? (
                <Suspense fallback={null}>
                  <BridgeWallet
                    onChange={setWallet}
                    owner={currentAccount?.owner as Address | undefined}
                  />
                </Suspense>
              ) : null}
              <BridgePanel
                headerSlot={headerSlot}
                key={request.turn}
                link={request.link}
                needsBaseEth={needsBaseEth}
                networkSlug={networkSlug}
                onStatusChange={setStatus}
                onStepBackChange={handleStepBackChange}
                transferId={request.transferId}
                wallet={wallet}
              />
            </>
          )}

          <BridgeFacts />
        </div>
      </div>
    </PageLayoutFeed>
  );
};

export default Bridge;
