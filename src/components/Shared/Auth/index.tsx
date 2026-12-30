import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useAccount } from "wagmi";
import {
  preloadWeb3Provider,
  useWeb3Ready
} from "@/components/Common/Providers/DeferredWeb3Provider";
import Login from "@/components/Shared/Auth/Login";
import { SignupMessage } from "@/components/Shared/Auth/Signup/ChooseUsername";
import SignupProgress from "@/components/Shared/Auth/Signup/SignupProgress";
import { useSignupStore } from "@/components/Shared/Auth/Signup/signupStore";
import { useIsDialogLeaving } from "@/components/Shared/UI/DialogPresence";
import { AvatarImage } from "@/components/Shared/UI/Image";
import cn from "@/helpers/cn";
import { SURFACE_WELL_FRAMED_CLASS } from "@/helpers/surfaceLayers";
import useLastShown from "@/hooks/useLastShown";
import { useLocale } from "@/hooks/useLocale";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import AuthDialogSkeleton from "./AuthDialogSkeleton";
import AuthMessage from "./AuthMessage";
import Signup from "./Signup";

const NotConnected = ({ isLogin }: { isLogin?: boolean }) => {
  const { t } = useLocale();

  return (
    <AuthMessage
      description={t("auth.connectWalletDescription")}
      title={isLogin ? t("auth.loginTitle") : t("auth.signupTitle")}
    />
  );
};

const GuestIntentPreview = () => {
  const { guestIntent } = useAuthModalStore();
  // Closing drops the intent; the row stays until the dialog has left.
  const preview = useLastShown(!useIsDialogLeaving(), guestIntent?.preview);

  if (!preview) {
    return null;
  }

  return (
    <div
      className={cn(
        SURFACE_WELL_FRAMED_CLASS,
        "flex items-center gap-2.5 p-2.5 text-left"
      )}
    >
      {preview.avatar ? (
        <AvatarImage
          alt=""
          className="size-9 shrink-0 rounded-avatar bg-surface-raised object-cover"
          height={36}
          src={preview.avatar}
          width={36}
        />
      ) : (
        <span className="flex size-9 shrink-0 items-center justify-center rounded-avatar bg-surface-raised font-semibold text-sm text-text-secondary uppercase">
          {(preview.name ?? preview.text).slice(0, 1)}
        </span>
      )}
      <div className="min-w-0 flex-1">
        {preview.name ? (
          <span className="block truncate font-semibold text-sm">
            {preview.name}
          </span>
        ) : null}
        <span className="block break-words text-sm text-text-secondary">
          {preview.text}
        </span>
      </div>
    </div>
  );
};

const AuthReady = () => {
  const { t } = useLocale();
  const isWeb3Ready = useWeb3Ready();
  const { authModalType, setShowAuthModal, guestIntent } = useAuthModalStore();
  const { screen: signupScreen, setScreen: setSignupScreen } = useSignupStore();
  const [hasAccounts, setHasAccounts] = useState<boolean | null>(null);
  const { isConnected } = useAccount();
  const pageNumber = authModalType === "signup" ? "2" : "1";
  const containerRef = useRef<HTMLDivElement>(null);
  const [pageHeight, setPageHeight] = useState<number | null>(null);

  /*
    Both steps are absolutely stacked so they can slide over each other, which
    left the container without a height of its own: it needed a fixed minimum
    (28rem) to keep the dialog open at all, and that minimum was the empty band
    under the shorter step. Measuring the visible step and animating the
    container to it gives each step exactly its own height, and the dialog
    changes size instead of jumping.
  */
  useLayoutEffect(() => {
    const content = containerRef.current?.querySelector<HTMLElement>(
      `[data-page-id="${pageNumber}"] > div`
    );

    if (!content) {
      setPageHeight(null);
      return;
    }

    const syncHeight = () => {
      const measured = Math.max(
        content.scrollHeight,
        content.offsetHeight,
        content.getBoundingClientRect().height
      );
      setPageHeight(Math.ceil(measured));
    };

    syncHeight();

    if (typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver(syncHeight);
    observer.observe(content);

    return () => observer.disconnect();
  }, [hasAccounts, isConnected, isWeb3Ready, pageNumber, signupScreen]);

  const handleSwitchToSignup = () => {
    setSignupScreen("choose");
    setShowAuthModal(true, "signup", guestIntent ?? undefined);
  };

  const handleSwitchToLogin = () => {
    setShowAuthModal(true, "login", guestIntent ?? undefined);
  };

  const alreadyHaveAccountCopy = t("auth.signup.alreadyHaveAccount");
  const alreadyHaveSplitIndex = Math.max(
    alreadyHaveAccountCopy.indexOf("?"),
    alreadyHaveAccountCopy.indexOf("？")
  );
  const alreadyHavePrompt =
    alreadyHaveSplitIndex > -1
      ? alreadyHaveAccountCopy.slice(0, alreadyHaveSplitIndex + 1).trim()
      : "";
  const alreadyHaveAction =
    alreadyHaveSplitIndex > -1
      ? alreadyHaveAccountCopy.slice(alreadyHaveSplitIndex + 1).trim()
      : alreadyHaveAccountCopy;

  return (
    <div
      className="t-page-slide m-4 transition-[height] duration-200 ease-standard motion-reduce:transition-none md:m-5"
      data-page={pageNumber}
      ref={containerRef}
      style={pageHeight === null ? undefined : { height: pageHeight }}
      translate="no"
    >
      <section
        className={cn(
          "t-page p-0",
          pageNumber === "1" ? "overflow-visible" : "overflow-hidden"
        )}
        data-page-id="1"
      >
        {isWeb3Ready ? (
          <div className="space-y-4 md:space-y-5">
            <GuestIntentPreview />
            {isConnected ? (
              hasAccounts === null ? null : hasAccounts ? (
                <AuthMessage
                  description={t("auth.signMessageDescription")}
                  title={t("auth.chooseAccountTitle")}
                />
              ) : (
                <SignupMessage />
              )
            ) : (
              <NotConnected isLogin />
            )}
            <Login setHasAccounts={setHasAccounts} />
            <div className="flex items-center justify-center gap-1.5 border-border-default border-t pt-3 text-sm text-text-secondary">
              <span>{t("guest.join.title")}</span>
              <button
                className="font-semibold text-brand-text outline-hidden transition-colors duration-150 ease-standard hover:underline focus-visible:underline"
                onClick={handleSwitchToSignup}
                type="button"
              >
                {t("guest.join.signup")}
              </button>
            </div>
          </div>
        ) : (
          <AuthDialogSkeleton />
        )}
      </section>
      <section
        className={cn(
          "t-page p-0",
          pageNumber === "2" ? "overflow-visible" : "overflow-hidden"
        )}
        data-page-id="2"
      >
        {isWeb3Ready ? (
          <div className="space-y-4 md:space-y-5">
            <SignupProgress isWalletConnected={isConnected} />
            {!isConnected && <NotConnected />}
            <Signup />
            {signupScreen === "choose" ? (
              <div className="flex items-center justify-center gap-1.5 border-border-default border-t pt-3 text-sm text-text-secondary">
                {alreadyHavePrompt ? <span>{alreadyHavePrompt}</span> : null}
                <button
                  className="font-semibold text-brand-text outline-hidden transition-colors duration-150 ease-standard hover:underline focus-visible:underline"
                  onClick={handleSwitchToLogin}
                  type="button"
                >
                  {alreadyHaveAction}
                </button>
              </div>
            ) : null}
          </div>
        ) : (
          <AuthDialogSkeleton />
        )}
      </section>
    </div>
  );
};

const Auth = () => {
  useEffect(() => {
    void preloadWeb3Provider();
  }, []);

  return <AuthReady />;
};

export default Auth;
