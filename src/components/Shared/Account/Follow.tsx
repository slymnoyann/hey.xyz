import { lazy, Suspense, useState } from "react";
import {
  preloadWeb3Provider,
  useWeb3Ready
} from "@/components/Common/Providers/DeferredWeb3Provider";
import { buildAccountAuthIntent } from "@/helpers/buildGuestAuthIntent";
import { useLocale } from "@/hooks/useLocale";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import FollowButtonShell, { type FollowProps } from "./FollowButtonShell";

// A guest's button only opens the login: it must not wait for the wallet
// library, which used to come with it on every profile.
const FollowAuthenticated = lazy(() => import("./FollowAuthenticated"));

const Follow = (props: FollowProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const { setShowAuthModal } = useAuthModalStore();
  const isWeb3Ready = useWeb3Ready();
  const [isRequested, setIsRequested] = useState(false);
  const followLabel = props.title ?? t("account.follow");
  const variant = props.variant ?? "secondary";

  if (!currentAccount) {
    return (
      <FollowButtonShell
        buttonClassName={props.buttonClassName}
        label={followLabel}
        onClick={() =>
          setShowAuthModal(
            true,
            "login",
            buildAccountAuthIntent(props.account, "follow")
          )
        }
        small={props.small}
        variant={variant}
      />
    );
  }

  // The wallet library follows a few seconds after the page. A tap before that
  // is kept and carried out, instead of meeting a grey button that does nothing.
  const pendingButton = (
    <FollowButtonShell
      buttonClassName={props.buttonClassName}
      disabled={isRequested}
      label={followLabel}
      onClick={() => {
        setIsRequested(true);
        void preloadWeb3Provider();
      }}
      small={props.small}
      variant={variant}
    />
  );

  if (!isWeb3Ready) {
    return pendingButton;
  }

  return (
    <Suspense fallback={pendingButton}>
      <FollowAuthenticated
        {...props}
        startNow={isRequested}
        variant={variant}
      />
    </Suspense>
  );
};

export default Follow;
