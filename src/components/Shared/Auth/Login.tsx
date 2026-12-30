import { ChevronRightIcon, WalletIcon } from "@heroicons/react/24/outline";
import { AnimatePresence, motion } from "motion/react";
import type { Dispatch, SetStateAction } from "react";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useAccount, useDisconnect, useSignMessage } from "wagmi";
import SingleAccount from "@/components/Shared/Account/SingleAccount";
import Loader from "@/components/Shared/Loader";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import ErrorMessage from "@/components/Shared/UI/ErrorMessage";
import Spinner from "@/components/Shared/UI/Spinner";
import { HEY_APP } from "@/data/constants";
import { ERRORS } from "@/data/errors";
import errorToast from "@/helpers/errorToast";
import { guestReturnPath } from "@/helpers/guestAuthIntent";
import reloadAllTabs from "@/helpers/reloadAllTabs";
import syncSignlessSessionAfterAuth from "@/helpers/signless/syncSignlessSessionAfterAuth";
import { useLocale } from "@/hooks/useLocale";
import {
  type ChallengeRequest,
  ManagedAccountsVisibility,
  useAccountsAvailableQuery,
  useAuthenticateMutation,
  useChallengeMutation
} from "@/indexer/generated";
import { authModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { signIn } from "@/store/persisted/useAuthStore";
import { EXPANSION_EASE } from "@/variants";
import SignupCard from "./SignupCard";
import WalletSelector from "./WalletSelector";

interface LoginProps {
  setHasAccounts: Dispatch<SetStateAction<boolean | null>>;
}

const SIGNLESS_SYNC_TIMEOUT_MS = 3000;

const Login = ({ setHasAccounts }: LoginProps) => {
  const { t } = useLocale();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loggingInAccountId, setLoggingInAccountId] = useState<null | string>(
    null
  );
  const [isExpanded, setIsExpanded] = useState(true);

  const resetSubmitting = useCallback(() => {
    setIsSubmitting(false);
    setLoggingInAccountId(null);
  }, []);

  const onError = useCallback(
    (error?: any) => {
      resetSubmitting();
      errorToast(error);
    },
    [resetSubmitting]
  );

  const { disconnect } = useDisconnect();
  const { address, connector: activeConnector } = useAccount();
  const { signMessageAsync } = useSignMessage({
    mutation: { onError }
  });
  // Challenge / authenticate failures are shown inline (ErrorMessage below);
  // a toast on top said the same thing twice.
  const [loadChallenge, { error: errorChallenge }] = useChallengeMutation({
    onError: resetSubmitting
  });
  const [authenticate, { error: errorAuthenticate }] = useAuthenticateMutation({
    onError: resetSubmitting
  });

  const { data, error, loading, refetch } = useAccountsAvailableQuery({
    skip: !address,
    variables: {
      accountsAvailableRequest: {
        hiddenFilter: ManagedAccountsVisibility.NoneHidden,
        managedBy: address
      },
      lastLoggedInAccountRequest: { address }
    }
  });

  useEffect(() => {
    if (!address) {
      setHasAccounts(null);
      return;
    }

    if (loading && !data) {
      setHasAccounts(null);
      return;
    }

    if (error && !data) {
      setHasAccounts(null);
      return;
    }

    if (!data) {
      return;
    }

    setHasAccounts(data.accountsAvailable.items.length > 0);
    setIsExpanded(true);
  }, [address, data, error, loading, setHasAccounts]);

  const allAccounts = data?.accountsAvailable.items || [];
  const lastLogin = data?.lastLoggedInAccount;

  const remainingAccounts = lastLogin
    ? allAccounts
        .filter(({ account }) => account.address !== lastLogin.address)
        .map(({ account }) => account)
    : allAccounts.map(({ account }) => account);

  const accounts = lastLogin
    ? [lastLogin, ...remainingAccounts]
    : remainingAccounts;

  const handleSign = async (account: string) => {
    const isManager = allAccounts.some(
      ({ account: a, __typename }) =>
        __typename === "AccountManaged" && a.address === account
    );

    const meta = { account, app: HEY_APP };
    const request: ChallengeRequest = isManager
      ? { accountManager: { manager: address, ...meta } }
      : { accountOwner: { owner: address, ...meta } };

    try {
      setLoggingInAccountId(account || null);
      setIsSubmitting(true);
      const challenge = await loadChallenge({
        variables: { request }
      });

      if (!challenge?.data?.challenge?.text) {
        resetSubmitting();

        // A GraphQL error is already shown inline (errorChallenge).
        if (!challenge?.errors?.length) {
          toast.error(t("common.errors.somethingWentWrong"));
        }

        return;
      }

      const signature = await signMessageAsync({
        message: challenge?.data?.challenge?.text
      });

      const auth = await authenticate({
        variables: { request: { id: challenge.data.challenge.id, signature } }
      });

      if (auth.data?.authenticate.__typename === "AuthenticationTokens") {
        const accessToken = auth.data?.authenticate.accessToken;
        const refreshToken = auth.data?.authenticate.refreshToken;
        const idToken = auth.data?.authenticate.idToken;
        signIn({ accessToken, idToken, refreshToken });
        // A slow CurrentSession read must not hold the login spinner; the
        // signless health check runs again after the reload anyway.
        await Promise.race([
          syncSignlessSessionAfterAuth(account as `0x${string}`),
          new Promise((resolve) =>
            setTimeout(resolve, SIGNLESS_SYNC_TIMEOUT_MS)
          )
        ]);
        try {
          umami.track("login");
        } catch {
          //
        }
        reloadAllTabs(guestReturnPath(authModalStore.getState().guestIntent));
        return;
      }

      if (auth.errors?.length) {
        resetSubmitting();
        return;
      }

      return onError({ message: ERRORS.SomethingWentWrong });
    } catch (error) {
      onError(error);
    }
  };

  return activeConnector?.id ? (
    <div className="space-y-3">
      <div className="space-y-2.5">
        {errorChallenge || errorAuthenticate ? (
          <ErrorMessage
            error={errorChallenge || errorAuthenticate}
            title={t("common.errors.somethingWentWrong")}
          />
        ) : null}
        {error && !data ? (
          <Card className="w-full space-y-3 p-4" variant="panel">
            <ErrorMessage
              error={error}
              title={t("common.errors.somethingWentWrong")}
            />
            <Button
              className="w-full"
              onClick={() => void refetch()}
              outline
              type="button"
            >
              {t("common.retry")}
            </Button>
          </Card>
        ) : loading && !data ? (
          <Card className="w-full" variant="panel">
            <Loader
              className="my-4"
              message={t("common.loader.loadingManagedAccounts")}
              small
            />
          </Card>
        ) : accounts.length > 0 ? (
          <AnimatePresence mode="popLayout">
            {isExpanded && (
              <motion.div
                animate="visible"
                initial="hidden"
                variants={{
                  hidden: { height: 0, opacity: 0, overflow: "hidden" },
                  visible: {
                    height: "auto",
                    opacity: 1,
                    transition: { duration: 0.2, ease: EXPANSION_EASE }
                  }
                }}
              >
                <Card
                  className="max-h-[50vh] w-full overflow-y-auto"
                  variant="panel"
                >
                  {accounts.map((account, index) => {
                    const isSigningIn =
                      isSubmitting && loggingInAccountId === account.address;

                    return (
                      <motion.div
                        custom={index}
                        key={account.address}
                        variants={{
                          hidden: { opacity: 0, y: 20 },
                          visible: {
                            opacity: 1,
                            transition: { duration: 0.1 },
                            y: 0
                          }
                        }}
                      >
                        {/*
                          The whole row signs in. The old row highlighted on
                          hover but only the right-hand button responded, which
                          read as a broken row.
                        */}
                        <button
                          aria-label={`${t("navbar.login")} ${account.username?.value ?? ""}`}
                          className="flex w-full items-center justify-between gap-3 p-3 text-left transition-colors duration-150 hover:bg-surface-hover focus-visible:bg-surface-hover disabled:cursor-progress"
                          disabled={isSubmitting}
                          onClick={() => handleSign(account.address)}
                          type="button"
                        >
                          <SingleAccount
                            account={account}
                            hideFollowButton
                            hideUnfollowButton
                            linkToAccount={false}
                            showUserPreview={false}
                          />
                          {isSigningIn ? (
                            <Spinner className="mr-1 shrink-0" size="sm" />
                          ) : (
                            <ChevronRightIcon
                              aria-hidden
                              className="mr-1 size-icon-lg shrink-0 text-text-secondary"
                            />
                          )}
                        </button>
                      </motion.div>
                    );
                  })}
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        ) : (
          <SignupCard />
        )}
        <button
          className="flex min-h-9 items-center space-x-1 text-sm underline sm:min-h-11"
          onClick={() => disconnect?.()}
          type="reset"
        >
          <WalletIcon className="size-icon-sm" />
          <div>{t("auth.changeWallet")}</div>
        </button>
      </div>
    </div>
  ) : (
    <WalletSelector />
  );
};

export default Login;
