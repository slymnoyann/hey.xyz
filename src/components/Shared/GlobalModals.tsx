import { lazy, Suspense } from "react";
import NewPostModalHost from "@/components/Composer/NewPostModalHost";
import AuthDialogSkeleton from "@/components/Shared/Auth/AuthDialogSkeleton";
import AuthShell from "@/components/Shared/Auth/AuthShell";
import { useSignupStore } from "@/components/Shared/Auth/Signup/signupStore";
import Skeleton from "@/components/Shared/Skeleton";
import DialogPresence from "@/components/Shared/UI/DialogPresence";
import Modal from "@/components/Shared/UI/Modal";
import { forgetGuestAction } from "@/helpers/guestAuthIntent";
import { useLocale } from "@/hooks/useLocale";
import { formatTranslation } from "@/i18n/formatTranslation";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useCollectPostModalStore } from "@/store/non-persisted/modal/useCollectPostModalStore";
import {
  fundModalStore,
  useFundModalStore
} from "@/store/non-persisted/modal/useFundModalStore";
import { useGiftPremiumModalStore } from "@/store/non-persisted/modal/useGiftPremiumModalStore";
import { usePinPostModalStore } from "@/store/non-persisted/modal/usePinPostModalStore";
import { usePremiumCheckoutModalStore } from "@/store/non-persisted/modal/usePremiumCheckoutModalStore";
import { useReportAccountModalStore } from "@/store/non-persisted/modal/useReportAccountModalStore";
import { useReportPostModalStore } from "@/store/non-persisted/modal/useReportPostModalStore";
import { useStockLoanModalStore } from "@/store/non-persisted/modal/useStockLoanModalStore";
import { useSuperFollowModalStore } from "@/store/non-persisted/modal/useSuperFollowModalStore";
import { useSuperJoinModalStore } from "@/store/non-persisted/modal/useSuperJoinModalStore";
import { useSwitchAccountModalStore } from "@/store/non-persisted/modal/useSwitchAccountModalStore";
import { useTipModalStore } from "@/store/non-persisted/modal/useTipModalStore";
import { useMediaLightboxStore } from "@/store/non-persisted/useMediaLightboxStore";

const SuperFollow = lazy(
  () => import("@/components/Shared/Account/SuperFollow")
);
const SwitchAccounts = lazy(
  () => import("@/components/Shared/Account/SwitchAccounts")
);
const TopUp = lazy(() => import("@/components/Shared/Account/TopUp"));
const SuperJoin = lazy(() => import("@/components/Shared/Group/SuperJoin"));
const CollectPost = lazy(() => import("@/components/Shared/Modal/CollectPost"));
const ReportAccount = lazy(
  () => import("@/components/Shared/Modal/ReportAccount")
);
const PinPostConfirm = lazy(
  () => import("@/components/Shared/Modal/PinPostConfirm")
);
const ReportPost = lazy(() => import("@/components/Shared/Modal/ReportPost"));
const TipMenu = lazy(() => import("@/components/Shared/TipMenu"));
const GiftPremiumModal = lazy(
  () => import("@/components/Account/Menu/GiftPremiumModal")
);
const PremiumSelfCheckoutHost = lazy(
  () => import("@/components/Premium/PremiumSelfCheckoutHost")
);
const StockLoanDialog = lazy(
  () => import("@/components/Shared/TokenizedStock/Loan/StockLoanDialog")
);
const Auth = lazy(() => import("./Auth"));

const ModalBodyLoader = () => (
  <div aria-busy="true" className="space-y-4 p-5">
    <div className="space-y-2">
      <Skeleton className="h-4 w-44 rounded" />
      <Skeleton className="h-3.5 w-full rounded" />
      <Skeleton className="h-3.5 w-4/5 rounded" />
    </div>
    <Skeleton className="h-11 w-full rounded-control" />
    <Skeleton className="h-10 w-full rounded-full" />
  </div>
);

const SwitchAccountsLoader = () => (
  <div aria-busy="true" className="space-y-1 p-2">
    {[0, 1, 2].map((slot) => (
      <div className="flex items-center gap-3 rounded-control p-2" key={slot}>
        <Skeleton className="size-10 shrink-0 rounded-avatar" />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Skeleton className="h-3.5 w-28 rounded" />
          <Skeleton className="h-3 w-20 rounded" />
        </div>
      </div>
    ))}
  </div>
);

const TipModalLoader = () => (
  <div aria-busy="true" className="space-y-4 p-5">
    <div className="flex items-center justify-between gap-2">
      <Skeleton className="h-3.5 w-24 rounded" />
      <Skeleton className="h-3.5 w-16 rounded" />
    </div>
    <div className="flex flex-wrap gap-2">
      {[0, 1, 2, 3, 4].map((slot) => (
        <Skeleton className="h-9 w-16 rounded-full" key={slot} />
      ))}
    </div>
    <Skeleton className="h-10 w-full rounded-full" />
  </div>
);

const GlobalModals = () => {
  const { t } = useLocale();
  const isMediaLightboxOpen = useMediaLightboxStore().isOpen;
  const { setShow: setShowSwitchAccountModal, show: showSwitchAccountModal } =
    useSwitchAccountModalStore();
  const { authModalType, guestIntent, showAuthModal, setShowAuthModal } =
    useAuthModalStore();
  const {
    reportingAccount,
    showReportAccountModal,
    setShowReportAccountModal
  } = useReportAccountModalStore();
  const { reportingPostId, showReportPostModal, setShowReportPostModal } =
    useReportPostModalStore();
  const { collectingPostSlug, showCollectPostModal, setShowCollectPostModal } =
    useCollectPostModalStore();
  const { showFundModal, setShowFundModal } = useFundModalStore();
  const { showSuperJoinModal, setShowSuperJoinModal, superJoiningGroup } =
    useSuperJoinModalStore();
  const {
    showSuperFollowModal,
    setShowSuperFollowModal,
    superFollowingAccount
  } = useSuperFollowModalStore();
  const { isPinned, setShowPinPostModal, showPinPostModal } =
    usePinPostModalStore();
  const { setShowTipModal, showTipModal, tipAccount, tipPost } =
    useTipModalStore();
  const {
    giftingAccount,
    initialGiftTier,
    setShowGiftPremiumModal,
    showGiftPremiumModal
  } = useGiftPremiumModalStore();
  const {
    setShowPremiumCheckoutModal,
    showPremiumCheckoutModal,
    targetTier: premiumCheckoutTargetTier
  } = usePremiumCheckoutModalStore();
  const { show: showStockLoan } = useStockLoanModalStore();
  const { screen: signupScreen } = useSignupStore();

  // A wall opened by tapping a heart has to say so: the old generic "Log in"
  // title left the reader guessing why the dialog appeared.
  const guestIntentTitle = guestIntent
    ? guestIntent.action === "join"
      ? `${t("group.join.label")} · ${guestIntent.preview?.name}`
      : guestIntent.action === "follow"
        ? formatTranslation(t("auth.guestIntent.followTitle"), {
            name: guestIntent.accountName ?? ""
          })
        : guestIntent.action === "like"
          ? t("auth.guestIntent.likeTitle")
          : guestIntent.action === "comment"
            ? t("auth.guestIntent.commentTitle")
            : guestIntent.action === "repost"
              ? t("auth.guestIntent.repostTitle")
              : guestIntent.action === "quote"
                ? t("auth.guestIntent.quoteTitle")
                : guestIntent.action === "bookmark"
                  ? t("auth.guestIntent.bookmarkTitle")
                  : guestIntent.action === "tip"
                    ? t("auth.guestIntent.tipTitle")
                    : t("auth.guestIntent.postTitle")
    : null;

  const authModalTitle =
    authModalType === "signup"
      ? signupScreen === "minting"
        ? t("auth.signup.mintingTitle")
        : signupScreen === "success"
          ? t("auth.signup.successTitle")
          : t("shared.signupTitle")
      : (guestIntentTitle ?? t("navbar.login"));

  const isSignupLockedStep =
    authModalType === "signup" &&
    (signupScreen === "minting" || signupScreen === "success");

  const handleCloseAuthModal = () => {
    // Dismissing the dialog cancels the promise too, so a like that waited
    // behind it cannot fire on some later sign-in.
    forgetGuestAction();
    setShowAuthModal(false, authModalType);
  };

  return (
    <>
      <Modal
        onClose={() => setShowReportPostModal(false, reportingPostId)}
        show={showReportPostModal}
        title={t("shared.modal.reportPost")}
      >
        {showReportPostModal ? (
          <Suspense fallback={<ModalBodyLoader />}>
            <ReportPost postId={reportingPostId} />
          </Suspense>
        ) : null}
      </Modal>
      <Modal
        onClose={() => setShowCollectPostModal(false, collectingPostSlug)}
        show={showCollectPostModal}
        title={t("post.collect.title")}
      >
        {showCollectPostModal ? (
          <Suspense fallback={<ModalBodyLoader />}>
            <CollectPost postSlug={collectingPostSlug} />
          </Suspense>
        ) : null}
      </Modal>
      <Modal
        onClose={() => setShowReportAccountModal(false, reportingAccount)}
        show={showReportAccountModal}
        title={t("shared.modal.reportAccount")}
      >
        {showReportAccountModal ? (
          <Suspense fallback={<ModalBodyLoader />}>
            <ReportAccount account={reportingAccount} />
          </Suspense>
        ) : null}
      </Modal>
      <Modal
        onClose={() => setShowSwitchAccountModal(false)}
        show={showSwitchAccountModal}
        size="xs"
        title={t("navbar.switchAccount")}
      >
        {showSwitchAccountModal ? (
          <Suspense fallback={<SwitchAccountsLoader />}>
            <SwitchAccounts onClose={() => setShowSwitchAccountModal(false)} />
          </Suspense>
        ) : null}
      </Modal>
      <AuthShell
        onClose={handleCloseAuthModal}
        preventDismiss={isSignupLockedStep}
        show={showAuthModal}
        title={authModalTitle}
      >
        {showAuthModal ? (
          <Suspense
            fallback={
              <div className="m-3 md:m-5">
                <AuthDialogSkeleton />
              </div>
            }
          >
            <Auth />
          </Suspense>
        ) : null}
      </AuthShell>
      {/* Nested inside Reels when lightbox is open — sibling Dialogs are inert. */}
      {isMediaLightboxOpen ? null : <NewPostModalHost />}
      <Modal
        onClose={() => {
          fundModalStore.getState().clearPendingDepositSuccess();
          setShowFundModal({ showFundModal: false });
        }}
        show={showFundModal}
        size="sm"
        title={t("shared.modal.deposit")}
      >
        {showFundModal ? (
          <Suspense fallback={<ModalBodyLoader />}>
            <TopUp />
          </Suspense>
        ) : null}
      </Modal>
      <Modal
        onClose={() => setShowSuperJoinModal(false, superJoiningGroup)}
        show={showSuperJoinModal}
        title={t("group.join.superJoin")}
      >
        {showSuperJoinModal ? (
          <Suspense fallback={<ModalBodyLoader />}>
            <SuperJoin />
          </Suspense>
        ) : null}
      </Modal>
      <Modal
        onClose={() => setShowSuperFollowModal(false, superFollowingAccount)}
        show={showSuperFollowModal}
        title={t("shared.modal.superFollow")}
      >
        {showSuperFollowModal ? (
          <Suspense fallback={<ModalBodyLoader />}>
            <SuperFollow />
          </Suspense>
        ) : null}
      </Modal>
      <Modal
        onClose={() => setShowPinPostModal(false)}
        show={showPinPostModal}
        size="xs"
        title={isPinned ? t("post.menu.unpin") : t("shared.modal.pinPost")}
      >
        {showPinPostModal ? (
          <Suspense fallback={<ModalBodyLoader />}>
            <PinPostConfirm />
          </Suspense>
        ) : null}
      </Modal>
      <Modal
        onClose={() => setShowTipModal(false)}
        show={showTipModal}
        size="xs"
        title={t("common.accessibility.tip")}
      >
        {showTipModal && (tipPost || tipAccount) ? (
          <Suspense fallback={<TipModalLoader />}>
            <TipMenu
              account={tipAccount}
              closePopover={() => setShowTipModal(false)}
              post={tipPost}
            />
          </Suspense>
        ) : null}
      </Modal>
      <Modal
        onClose={() => setShowGiftPremiumModal(false)}
        show={showGiftPremiumModal}
        size="sm"
        title={t("premium.gift.title")}
      >
        {showGiftPremiumModal && giftingAccount ? (
          <Suspense fallback={<ModalBodyLoader />}>
            <GiftPremiumModal
              account={giftingAccount}
              initialSelectedTier={initialGiftTier}
              onClose={() => setShowGiftPremiumModal(false)}
            />
          </Suspense>
        ) : null}
      </Modal>
      <DialogPresence>
        {showPremiumCheckoutModal ? (
          <Suspense fallback={null}>
            <PremiumSelfCheckoutHost
              onClose={() => setShowPremiumCheckoutModal(false)}
              targetTier={premiumCheckoutTargetTier}
            />
          </Suspense>
        ) : null}
      </DialogPresence>
      <DialogPresence>
        {showStockLoan ? (
          <Suspense fallback={null}>
            <StockLoanDialog />
          </Suspense>
        ) : null}
      </DialogPresence>
    </>
  );
};

export default GlobalModals;
