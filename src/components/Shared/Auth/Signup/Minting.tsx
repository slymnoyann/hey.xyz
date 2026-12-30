import { useCallback, useEffect, useRef, useState } from "react";
import Button from "@/components/Shared/UI/Button";
import Spinner from "@/components/Shared/UI/Spinner";
import { H4 } from "@/components/Shared/UI/Typography";
import { HEY_USERNAME_NAMESPACE } from "@/data/constants";
import errorToast from "@/helpers/errorToast";
import { isReferrerNotEligibleCode } from "@/helpers/referral/isReferrerNotEligibleCode";
import {
  clearStoredReferralCode,
  readStoredReferralCode
} from "@/helpers/referral/referralStorage";
import { registerReferral } from "@/helpers/supabase/registerReferral";
import { trackFunnel } from "@/helpers/trackFunnel";
import { useVisibilityChange } from "@/hooks/browserHooks";
import { useLocale } from "@/hooks/useLocale";
import { useAccountQuery } from "@/indexer/generated";
import { useSignupStore } from "./signupStore";

const MINTING_TIMEOUT_MS = 50_000;

const Minting = () => {
  const { t } = useLocale();
  const documentVisible = useVisibilityChange();
  const {
    chosenUsername,
    onboardingToken,
    setAccountAddress,
    setScreen,
    transactionHash
  } = useSignupStore();
  const handledAccountRef = useRef<string | null>(null);
  const [isTimedOut, setIsTimedOut] = useState(false);
  const [pollAttempt, setPollAttempt] = useState(0);

  const { data, error, refetch, startPolling, stopPolling } = useAccountQuery({
    notifyOnNetworkStatusChange: true,
    pollInterval: documentVisible ? 1500 : 0,
    skip: !transactionHash,
    variables: {
      request: {
        username: {
          localName: chosenUsername,
          namespace: HEY_USERNAME_NAMESPACE
        }
      }
    }
  });

  useEffect(() => {
    if (!transactionHash || isTimedOut) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setIsTimedOut(true);
      trackFunnel("signup_failed", { reason: "timeout", step: "minting" });
      stopPolling();
    }, MINTING_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [isTimedOut, stopPolling, transactionHash, pollAttempt]);

  useEffect(() => {
    if (error) {
      errorToast(error);
    }
  }, [error]);

  useEffect(() => {
    const account = data?.account;

    if (!transactionHash || !account?.address || isTimedOut) {
      return;
    }

    if (handledAccountRef.current === account.address) {
      return;
    }

    const completeSignup = async () => {
      setAccountAddress(account.address);

      const referrerLocalName = readStoredReferralCode();

      if (referrerLocalName && onboardingToken) {
        try {
          const result = await registerReferral({
            onboardingToken,
            refereeAddress: account.address,
            referrerLocalName
          });

          if (result.ok || isReferrerNotEligibleCode(result.code)) {
            clearStoredReferralCode();
          }
        } catch (referralError) {
          errorToast(referralError);
        }
      }

      handledAccountRef.current = account.address;
      setScreen("success");
    };

    void completeSignup();
  }, [
    data?.account,
    isTimedOut,
    onboardingToken,
    setAccountAddress,
    setScreen,
    transactionHash
  ]);

  const handleRetry = useCallback(() => {
    handledAccountRef.current = null;
    setIsTimedOut(false);
    setPollAttempt((attempt) => attempt + 1);
    void refetch().then(() => {
      if (!document.hidden) {
        startPolling(1500);
      }
    });
  }, [refetch, startPolling]);

  const handleBackToUsername = useCallback(() => {
    stopPolling();
    setScreen("choose");
  }, [setScreen, stopPolling]);

  return (
    <div
      className="mx-4 my-6 flex flex-col items-center justify-center md:m-8"
      translate="no"
    >
      <H4>{t("auth.signup.mintingTitle")}</H4>
      <div className="mt-3 text-center font-semibold text-text-secondary">
        {isTimedOut
          ? t("auth.signup.mintingSlow")
          : t("auth.signup.mintingDescription")}
      </div>
      {isTimedOut ? (
        <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
          <Button className="w-full" onClick={handleRetry} type="button">
            {t("common.retry")}
          </Button>
          <Button
            className="w-full"
            onClick={handleBackToUsername}
            outline
            type="button"
          >
            {t("auth.signup.backToUsername")}
          </Button>
        </div>
      ) : (
        <Spinner className="mt-8" />
      )}
    </div>
  );
};

export default Minting;
