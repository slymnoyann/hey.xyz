import {
  Dialog,
  DialogPanel,
  DialogTitle,
  Transition,
  TransitionChild
} from "@headlessui/react";
import {
  ArrowRightStartOnRectangleIcon,
  Cog6ToothIcon,
  GiftIcon,
  LanguageIcon,
  UsersIcon,
  XMarkIcon
} from "@heroicons/react/24/outline";
import type { ComponentType, CSSProperties, ReactNode, SVGProps } from "react";
import {
  Fragment,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";
import { useLocation } from "react-router";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import LoginButton from "@/components/Shared/LoginButton";
import SignupButton from "@/components/Shared/Navbar/SignupButton";
import AppearanceControl from "@/components/Shared/UI/AppearanceControl";
import GroupedListRow from "@/components/Shared/UI/GroupedListRow";
import OverlayBackdrop from "@/components/Shared/UI/OverlayBackdrop";
import SheetGrabber from "@/components/Shared/UI/SheetGrabber";
import {
  accountMatchesProfileRoute,
  parseProfileRouteParams
} from "@/helpers/accountMatchesProfileRoute";
import cn from "@/helpers/cn";
import type { DailyHpCelebration } from "@/helpers/dailyHpCard";
import errorToast from "@/helpers/errorToast";
import getAccount from "@/helpers/getAccount";
import { readProfileBootstrap } from "@/helpers/readProfileBootstrap";
import reloadAllTabs from "@/helpers/reloadAllTabs";
import type { DailyHpClaimStatus } from "@/helpers/supabase/dailyHpClaim";
import { SURFACE_CANVAS_CLASS } from "@/helpers/surfaceLayers";
import { T_PANEL_ENTER, T_PANEL_LEAVE } from "@/helpers/transitionsDev";
import useDailyHpClaim from "@/hooks/useDailyHpClaim";
import useDialogLeave from "@/hooks/useDialogLeave";
import useFreezeBackgroundScroll from "@/hooks/useFreezeBackgroundScroll";
import useLastShown from "@/hooks/useLastShown";
import { useLocale } from "@/hooks/useLocale";
import useSheetDragDismiss from "@/hooks/useSheetDragDismiss";
import useVisualViewportFrame, {
  getSheetPanelMaxHeight,
  getSheetViewportFrameStyle
} from "@/hooks/useVisualViewportFrame";
import type { TranslationKey } from "@/i18n/createTranslator";
import { formatTranslation } from "@/i18n/formatTranslation";
import { type AccountFragment, useAccountQuery } from "@/indexer/generated";
import { useMobileDrawerModalStore } from "@/store/non-persisted/modal/useMobileDrawerModalStore";
import { useSwitchAccountModalStore } from "@/store/non-persisted/modal/useSwitchAccountModalStore";
import { useAccountLinkStore } from "@/store/non-persisted/navigation/useAccountLinkStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import { signOut } from "@/store/persisted/useAuthStore";
import { NAV_RAIL_LINKS } from "./navItems.config";

type SheetIcon = ComponentType<SVGProps<SVGSVGElement>>;

interface SheetDestination {
  group: "account" | "library";
  href: string;
  icon: SheetIcon;
  titleKey: TranslationKey;
}

// Destinations that already have a permanent tab in the mobile bottom bar;
// repeating them in this sheet would show the same link twice on one screen.
const BOTTOM_NAV_PATHS = new Set(["/messages", "/wallet"]);

const SHEET_DESTINATIONS: SheetDestination[] = NAV_RAIL_LINKS.filter(
  ({ group, path }) => group !== "primary" && !BOTTOM_NAV_PATHS.has(path)
).map((link) => ({
  group: link.group === "library" ? "library" : "account",
  href: link.path,
  icon: link.outline,
  titleKey: link.titleKey
}));

const SHEET_ACCOUNT_DESTINATIONS = SHEET_DESTINATIONS.filter(
  (item) => item.group === "account"
);
const SHEET_LIBRARY_DESTINATIONS = SHEET_DESTINATIONS.filter(
  (item) => item.group === "library"
);

const preloadSwitchAccountsChunk = (): void => {
  void import("@/components/Shared/Account/SwitchAccounts");
};

const loadDailyHpModal = () =>
  import("@/components/Shared/DailyHp/DailyHpModal");

const DailyHpModal = lazy(loadDailyHpModal);

const SheetSection = ({ children }: { children: ReactNode }) => (
  // A single 44px row inside the 22px panel corner reads as a pill, while a
  // five-row group reads as a card. The control corner (14px) keeps every group
  // in the sheet in one family.
  <div className="divide-y divide-border-default overflow-hidden rounded-control border border-border-default bg-surface-raised">
    {children}
  </div>
);

interface SheetRowProps {
  ariaLabel?: string;
  destructive?: boolean;
  hideChevron?: boolean;
  href?: string;
  icon: SheetIcon;
  onClick?: () => void;
  title: string;
}

const SheetRow = ({
  ariaLabel,
  destructive = false,
  hideChevron = false,
  href,
  icon: Icon,
  onClick,
  title
}: SheetRowProps) => (
  <GroupedListRow
    ariaLabel={ariaLabel}
    destructive={destructive}
    hideChevron={hideChevron}
    href={href}
    onClick={onClick}
  >
    <Icon
      aria-hidden
      className={cn(
        "size-5 shrink-0",
        destructive ? undefined : "text-text-secondary"
      )}
    />
    <span>{title}</span>
  </GroupedListRow>
);

const MobileDrawerMenu = () => {
  const { t } = useLocale();
  const { pathname } = useLocation();
  const { currentAccount } = useAccountStore();
  const { cachedAccount } = useAccountLinkStore();
  const { setShow: setShowSwitchAccountModal } = useSwitchAccountModalStore();
  const { show, setShow: setShowMobileDrawer } = useMobileDrawerModalStore();
  const isLoggedIn = Boolean(currentAccount);
  const { claim, isClaiming, isUnavailable, status } = useDailyHpClaim();
  const [hasOpenedDailyHpModal, setHasOpenedDailyHpModal] = useState(false);
  const [isDailyHpModalOpen, setIsDailyHpModalOpen] = useState(false);
  const [frozenDailyHpStatus, setFrozenDailyHpStatus] =
    useState<DailyHpClaimStatus | null>(null);
  const [dailyHpCelebration, setDailyHpCelebration] =
    useState<DailyHpCelebration | null>(null);
  const { dialogProps, isOpen, mounted, transitionProps } =
    useDialogLeave(show);
  const viewportFrame = useVisualViewportFrame(show);
  const profileRoute = useMemo(
    () => parseProfileRouteParams(pathname),
    [pathname]
  );

  useFreezeBackgroundScroll(mounted);

  useEffect(() => {
    if (show && isLoggedIn) {
      preloadSwitchAccountsChunk();
    }
  }, [isLoggedIn, show]);

  const handleCloseDrawer = useCallback(() => {
    setShowMobileDrawer(false);
  }, [setShowMobileDrawer]);

  const { grabberTouchHandlers, isDragging, panelDragStyle } =
    useSheetDragDismiss({
      enabled: show,
      onDismiss: handleCloseDrawer
    });

  const { data } = useAccountQuery({
    fetchPolicy: "cache-first",
    skip: !profileRoute || isLoggedIn,
    variables: {
      request: {
        ...(profileRoute?.address
          ? { address: profileRoute.address }
          : { username: { localName: profileRoute?.username as string } })
      }
    }
  });

  const guestTitle = useMemo(() => {
    if (!profileRoute) {
      return t("guest.join.title");
    }

    let profileName: string | null = null;

    if (data?.account) {
      profileName = getAccount(data.account).name;
    } else if (
      cachedAccount &&
      accountMatchesProfileRoute(cachedAccount, profileRoute)
    ) {
      profileName = getAccount(cachedAccount).name;
    } else {
      const bootstrap = readProfileBootstrap(profileRoute);
      profileName = bootstrap?.name?.trim() || profileRoute.username || null;
    }

    if (!profileName) {
      return t("guest.join.title");
    }

    return formatTranslation(t("account.feed.guestFeed.followTitle"), {
      name: profileName
    });
  }, [cachedAccount, data?.account, profileRoute, t]);

  const handleOpenDailyHp = useCallback(() => {
    void loadDailyHpModal();
    handleCloseDrawer();
    setDailyHpCelebration(null);
    setHasOpenedDailyHpModal(true);
    setIsDailyHpModalOpen(true);
  }, [handleCloseDrawer]);

  const handleCloseDailyHp = useCallback(() => {
    setIsDailyHpModalOpen(false);
    setDailyHpCelebration(null);
  }, []);

  const handleClaimDailyHp = useCallback(async () => {
    setFrozenDailyHpStatus(status);
    const data = await claim();
    setFrozenDailyHpStatus(null);

    if (!data) {
      return;
    }

    if (data.justClaimed) {
      setDailyHpCelebration({
        cardCompleted: data.cardCompleted,
        earnedHp: data.earnedHp,
        step: data.step,
        topUp: data.topUp
      });
      return;
    }

    setDailyHpCelebration(null);
  }, [claim, status]);

  const handleSwitchAccount = useCallback(() => {
    preloadSwitchAccountsChunk();
    if (typeof umami !== "undefined") {
      umami.track("open_switch_account");
    }
    handleCloseDrawer();
    setShowSwitchAccountModal(true);
  }, [handleCloseDrawer, setShowSwitchAccountModal]);

  const handleLogout = useCallback(async () => {
    try {
      umami.track("logout");
      handleCloseDrawer();
      signOut();
      reloadAllTabs();
    } catch (error) {
      errorToast(error);
    }
  }, [handleCloseDrawer]);

  const panelMaxHeight = getSheetPanelMaxHeight(viewportFrame);
  const sheetFrameStyle = getSheetViewportFrameStyle(viewportFrame);
  const panelStyle = {
    maxHeight: panelMaxHeight,
    ...panelDragStyle,
    transition: isDragging ? "none" : undefined
  } satisfies CSSProperties;

  const sheetTitle = isLoggedIn ? t("navbar.menu") : guestTitle;
  const dailyHpClaimable =
    status && !status.excluded && status.state === "claimable"
      ? status.claimableHp
      : 0;
  const dailyHpProgress = status?.progress ?? 0;

  // Held: following a link or logging out changes the menu while it leaves.
  const menu = useLastShown(
    show,
    <>
      <div className="grid shrink-0 grid-cols-[2.25rem_1fr_2.25rem] items-center px-4 pb-2">
        <div aria-hidden className="size-9" />
        <DialogTitle className="truncate text-center font-semibold text-text-primary">
          {sheetTitle}
        </DialogTitle>
        <button
          aria-label={t("navbar.closeMenu")}
          className="flex size-9 items-center justify-center justify-self-end rounded-full text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary focus-visible:bg-surface-hover"
          onClick={handleCloseDrawer}
          type="button"
        >
          <XMarkIcon aria-hidden className="size-icon-lg" />
        </button>
      </div>
      <div className="no-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-5 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
        {isLoggedIn && currentAccount ? (
          <>
            <SheetSection>
              <GroupedListRow
                ariaLabel={t("navbar.yourProfile")}
                className="py-1.5"
                href={getAccount(currentAccount).link}
                onClick={handleCloseDrawer}
              >
                <SingleAccount
                  account={currentAccount as AccountFragment}
                  hideFollowButton
                  hideUnfollowButton
                  linkToAccount={false}
                  showUserPreview={false}
                />
              </GroupedListRow>
            </SheetSection>
            <SheetSection>
              <GroupedListRow
                ariaLabel={t("sidebar.dailyHpClaim.card.cardAria")}
                onClick={handleOpenDailyHp}
              >
                <GiftIcon
                  aria-hidden
                  className="size-icon-lg shrink-0 text-brand-text"
                />
                <span className="min-w-0 flex-1 truncate">
                  {t("sidebar.dailyHpClaim.title")}
                </span>
                <span className="flex shrink-0 items-center gap-1.5">
                  {dailyHpClaimable > 0 ? (
                    <span className="rounded-full bg-surface-selected px-2 py-0.5 font-semibold text-brand-text text-xs tabular-nums">
                      +{dailyHpClaimable} HP
                    </span>
                  ) : null}
                  {status ? (
                    <span className="rounded-full bg-surface-inset px-2 py-0.5 font-semibold text-text-secondary text-xs tabular-nums">
                      {formatTranslation(
                        t("sidebar.dailyHpClaim.card.progress"),
                        { progress: dailyHpProgress }
                      )}
                    </span>
                  ) : null}
                </span>
              </GroupedListRow>
            </SheetSection>
          </>
        ) : (
          <SheetSection>
            <div className="flex gap-2 p-4">
              <SignupButton className="min-w-0 flex-1" surface="mobile_menu" />
              <LoginButton
                className="min-w-0 flex-1"
                outline
                showIcon={false}
                surface="mobile_menu"
              />
            </div>
          </SheetSection>
        )}
        <SheetSection>
          {SHEET_ACCOUNT_DESTINATIONS.filter(
            (item) => isLoggedIn || item.href === "/stock"
          ).map((destination) => (
            <SheetRow
              href={destination.href}
              icon={destination.icon}
              key={destination.href}
              onClick={handleCloseDrawer}
              title={t(destination.titleKey)}
            />
          ))}
        </SheetSection>
        <SheetSection>
          {SHEET_LIBRARY_DESTINATIONS.filter(
            (item) => isLoggedIn || item.href === "/community"
          ).map((destination) => (
            <SheetRow
              href={destination.href}
              icon={destination.icon}
              key={destination.href}
              onClick={handleCloseDrawer}
              title={t(destination.titleKey)}
            />
          ))}
        </SheetSection>
        <SheetSection>
          {isLoggedIn ? (
            <>
              <SheetRow
                href="/settings"
                icon={Cog6ToothIcon}
                onClick={handleCloseDrawer}
                title={t("navbar.settings")}
              />
              <SheetRow
                icon={UsersIcon}
                onClick={handleSwitchAccount}
                title={t("navbar.switchAccount")}
              />
            </>
          ) : null}
          {/* Guests too: the auto-detected language is not always theirs. */}
          <SheetRow
            href="/settings/language"
            icon={LanguageIcon}
            onClick={handleCloseDrawer}
            title={t("language.title")}
          />
        </SheetSection>
        <SheetSection>
          <div className="p-1.5">
            <AppearanceControl variant="segmented" />
          </div>
        </SheetSection>
        {isLoggedIn ? (
          <SheetSection>
            <SheetRow
              destructive
              hideChevron
              icon={ArrowRightStartOnRectangleIcon}
              onClick={handleLogout}
              title={t("navbar.logout")}
            />
          </SheetSection>
        ) : null}
      </div>
    </>
  );

  return (
    <>
      <Transition as={Fragment} {...transitionProps}>
        <Dialog
          {...dialogProps}
          as="div"
          className="fixed inset-0 z-menu overflow-hidden overscroll-contain md:hidden"
          onClose={handleCloseDrawer}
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
                aria-label={t("navbar.accountMenu")}
                className={cn(
                  "t-panel-slide flex w-full flex-col overflow-hidden rounded-t-panel shadow-elevated",
                  SURFACE_CANVAS_CLASS,
                  isOpen && "is-open"
                )}
                style={panelStyle}
              >
                <SheetGrabber {...grabberTouchHandlers} />
                {menu}
              </DialogPanel>
            </TransitionChild>
          </div>
        </Dialog>
      </Transition>
      {hasOpenedDailyHpModal ? (
        <Suspense fallback={null}>
          <DailyHpModal
            celebration={dailyHpCelebration}
            isClaiming={isClaiming}
            isUnavailable={isUnavailable}
            onClaim={() => {
              void handleClaimDailyHp();
            }}
            onClose={handleCloseDailyHp}
            open={isDailyHpModalOpen}
            status={frozenDailyHpStatus ?? status}
          />
        </Suspense>
      ) : null}
    </>
  );
};

export default MobileDrawerMenu;
