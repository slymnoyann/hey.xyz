import { useCallback, useEffect, useRef, useState } from "react";
import Button from "@/components/Shared/UI/Button";
import Image from "@/components/Shared/UI/Image";
import { H4 } from "@/components/Shared/UI/Typography";
import { STATIC_IMAGES_URL } from "@/data/constants";
import { ERRORS } from "@/data/errors";
import errorToast from "@/helpers/errorToast";
import { startFirstSteps } from "@/helpers/firstSteps";
import { guestReturnPath } from "@/helpers/guestAuthIntent";
import reloadAllTabs from "@/helpers/reloadAllTabs";
import { failureReason, trackFunnel } from "@/helpers/trackFunnel";
import { useLocale } from "@/hooks/useLocale";
import { useSwitchAccountMutation } from "@/indexer/generated";
import { authModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { signIn } from "@/store/persisted/useAuthStore";
import type { ApolloClientError } from "@/types/errors";
import { useSignupStore } from "./signupStore";

const Success = () => {
  const { t } = useLocale();
  const { accountAddress, onboardingToken } = useSignupStore();
  const [hasError, setHasError] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onError = useCallback((error: ApolloClientError) => {
    setHasError(true);
    setIsSubmitting(false);
    trackFunnel("signup_failed", {
      reason: failureReason(error),
      step: "success"
    });
    errorToast(error);
  }, []);

  const [switchAccount] = useSwitchAccountMutation({ onError });

  const handleAuth = useCallback(async () => {
    try {
      setHasError(false);
      setIsSubmitting(true);

      const auth = await switchAccount({
        context: { headers: { "X-Access-Token": onboardingToken } },
        variables: { request: { account: accountAddress } }
      });

      if (auth.data?.switchAccount.__typename === "AuthenticationTokens") {
        const accessToken = auth.data?.switchAccount.accessToken;
        const refreshToken = auth.data?.switchAccount.refreshToken;
        const idToken = auth.data?.switchAccount.idToken;
        signIn({ accessToken, idToken, refreshToken });
        startFirstSteps(accountAddress);

        try {
          umami.track("signup");
        } catch {
          // Analytics must never block auth completion.
        }

        reloadAllTabs(guestReturnPath(authModalStore.getState().guestIntent));
        return;
      }

      return onError({
        message: ERRORS.SomethingWentWrong,
        name: ERRORS.SomethingWentWrong
      });
    } catch (error) {
      onError({
        message:
          error instanceof Error ? error.message : ERRORS.SomethingWentWrong,
        name: ERRORS.SomethingWentWrong
      });
    }
  }, [accountAddress, onboardingToken, onError, switchAccount]);

  const handleAuthRef = useRef(handleAuth);
  handleAuthRef.current = handleAuth;

  useEffect(() => {
    void handleAuthRef.current();
  }, []);

  return (
    <div
      className="mx-4 my-6 flex flex-col items-center justify-center md:m-8"
      translate="no"
    >
      <H4>{t("auth.signup.successTitle")}</H4>
      <div className="mt-3 text-center font-semibold text-text-secondary">
        {t("auth.signup.successDescription")}
      </div>
      <Image
        alt={t("auth.signup.successEmojiAlt")}
        className="mx-auto mt-8 size-14"
        height={56}
        src={`${STATIC_IMAGES_URL}/emojis/dizzy.png`}
        width={56}
      />
      {hasError ? (
        <div className="mt-8 flex w-full max-w-xs flex-col items-center gap-3">
          <p className="text-center text-sm text-text-secondary">
            {t("auth.signup.redirectFailed")}
          </p>
          <Button
            className="w-full"
            loading={isSubmitting}
            onClick={() => void handleAuth()}
            type="button"
          >
            {t("common.retry")}
          </Button>
        </div>
      ) : (
        <i className="mt-8 text-text-secondary">
          {t("auth.signup.redirecting")}
        </i>
      )}
    </div>
  );
};

export default Success;
