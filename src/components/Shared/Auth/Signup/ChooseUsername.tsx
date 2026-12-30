import { CheckIcon } from "@heroicons/react/24/outline";
import { account as accountMetadata } from "@lens-protocol/metadata";
import type { FocusEvent } from "react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useAccount, useSignMessage } from "wagmi";
import { z } from "zod";
import AuthMessage from "@/components/Shared/Auth/AuthMessage";
import Button from "@/components/Shared/UI/Button";
import { Form, useZodForm } from "@/components/Shared/UI/Form";
import Input from "@/components/Shared/UI/Input";
import Spinner from "@/components/Shared/UI/Spinner";
import { Caption } from "@/components/Shared/UI/Typography";
import {
  HEY_APP,
  HEY_USERNAME_NAMESPACE,
  LENS_USERNAME_MAX_LENGTH,
  LENS_USERNAME_MIN_LENGTH
} from "@/data/constants";
import { ERRORS } from "@/data/errors";
import { Regex } from "@/data/regex";
import errorToast from "@/helpers/errorToast";
import { prefersReducedMotion } from "@/helpers/prefersReducedMotion";
import { failureReason, trackFunnel } from "@/helpers/trackFunnel";
import uploadMetadata from "@/helpers/uploadMetadata";
import { buildUsernameSuggestions } from "@/helpers/usernameSuggestions";
import { useDebounce } from "@/hooks/browserHooks";
import useHandleWrongNetwork from "@/hooks/useHandleWrongNetwork";
import useInputErrorShake from "@/hooks/useInputErrorShake";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import { formatTranslation } from "@/i18n/formatTranslation";
import {
  PageSize,
  useAccountQuery,
  useAccountsQuery,
  useAuthenticateMutation,
  useChallengeMutation,
  useCreateAccountWithUsernameMutation
} from "@/indexer/generated";
import { useSignupStore } from "./signupStore";

export const SignupMessage = () => {
  const { t } = useLocale();

  return (
    <AuthMessage
      description={t("auth.signup.welcomeDescription")}
      title={t("auth.signup.welcomeTitle")}
    />
  );
};

const USERNAME_CHECK_DEBOUNCE_MS = 300;

const ChooseUsername = () => {
  const { t } = useLocale();
  const ValidationSchema = useMemo(
    () =>
      z.object({
        username: z
          .string()
          .min(LENS_USERNAME_MIN_LENGTH, {
            message: t("auth.signup.validation.usernameMin")
          })
          .max(LENS_USERNAME_MAX_LENGTH, {
            message: t("auth.signup.validation.usernameMax")
          })
          .regex(Regex.lensUsername, {
            message: t("auth.signup.validation.usernamePattern")
          })
      }),
    [t]
  );
  const {
    setChosenUsername,
    setScreen,
    setTransactionHash,
    setOnboardingToken
  } = useSignupStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { address } = useAccount();
  const handleWrongNetwork = useHandleWrongNetwork();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const form = useZodForm({ mode: "onChange", schema: ValidationSchema });
  const { clearError, showError, wrapRef } = useInputErrorShake();

  const onCompleted = (hash: string) => {
    setIsSubmitting(false);
    setChosenUsername(username);
    setTransactionHash(hash);
    setScreen("minting");
  };

  const onError = useCallback((error?: any) => {
    setIsSubmitting(false);
    trackFunnel("signup_failed", {
      reason: failureReason(error),
      step: "choose"
    });
    errorToast(error);
  }, []);

  const { signMessageAsync } = useSignMessage({ mutation: { onError } });
  const [loadChallenge] = useChallengeMutation({ onError });
  const [authenticate] = useAuthenticateMutation({ onError });

  const [createAccountWithUsername] = useCreateAccountWithUsernameMutation({
    onCompleted: async ({ createAccountWithUsername }) => {
      if (createAccountWithUsername.__typename === "CreateAccountResponse") {
        return onCompleted(createAccountWithUsername.hash);
      }

      if (createAccountWithUsername.__typename === "UsernameTaken") {
        return onError({ message: createAccountWithUsername.reason });
      }

      if (
        createAccountWithUsername.__typename ===
        "NamespaceOperationValidationFailed"
      ) {
        return onError({ message: createAccountWithUsername.reason });
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: createAccountWithUsername
      });
    },
    onError
  });

  const username = form.watch("username");
  const usernameValue = (username ?? "").toLowerCase();
  const checkedUsername = useDebounce(
    usernameValue,
    USERNAME_CHECK_DEBOUNCE_MS
  );
  // The answer on hand is about `checkedUsername`; until the typing stops it
  // says nothing about what is in the field.
  const isCheckPending = checkedUsername !== usernameValue;
  const canCheck = usernameValue.length >= LENS_USERNAME_MIN_LENGTH;
  const isInvalid = !form.formState.isValid;

  const { data: availabilityData, loading: isCheckingAvailability } =
    useAccountQuery({
      fetchPolicy: "no-cache",
      skip: !canCheck || isCheckPending || isInvalid,
      variables: {
        request: {
          username: {
            localName: checkedUsername,
            namespace: HEY_USERNAME_NAMESPACE
          }
        }
      }
    });

  const isAvailable =
    canCheck &&
    !isInvalid &&
    !isCheckPending &&
    !isCheckingAvailability &&
    availabilityData
      ? !availabilityData.account
      : null;

  useEffect(() => {
    if (!canCheck) {
      clearError();
    }
  }, [canCheck, clearError]);

  useEffect(() => {
    if (isAvailable === false || (canCheck && isInvalid)) {
      showError();
    }
  }, [canCheck, isAvailable, isInvalid, showError]);

  const validationMessage = form.formState.errors.username?.message?.toString();
  const errorMessage =
    isAvailable === false ? t("auth.signup.unavailable") : validationMessage;
  // "Taken" is also the moment to answer with something the reader can use.
  const suggestionBase = isAvailable === false ? usernameValue : null;
  const { data: takenAccountsData } = useAccountsQuery({
    fetchPolicy: "no-cache",
    skip: !suggestionBase,
    variables: {
      request: {
        filter: { searchBy: { localNameQuery: suggestionBase ?? "" } },
        pageSize: PageSize.Ten
      }
    }
  });
  const suggestions = useMemo(() => {
    if (!suggestionBase) {
      return [];
    }

    const takenLocalNames = (takenAccountsData?.accounts.items ?? []).flatMap(
      (item) => (item.username?.localName ? [item.username.localName] : [])
    );

    return buildUsernameSuggestions({
      localName: suggestionBase,
      takenLocalNames,
      year: new Date().getFullYear()
    });
  }, [suggestionBase, takenAccountsData]);

  const handleSuggestionSelect = (suggestion: string) => {
    form.setValue("username", suggestion, {
      shouldDirty: true,
      shouldValidate: true
    });
    clearError();
  };

  const handleSignup = async ({
    username
  }: z.infer<typeof ValidationSchema>) => {
    try {
      setIsSubmitting(true);
      await handleWrongNetwork();

      const challenge = await loadChallenge({
        variables: {
          request: { onboardingUser: { app: HEY_APP, wallet: address } }
        }
      });

      if (!challenge?.data?.challenge?.text) {
        setIsSubmitting(false);
        return toast.error(t("common.errors.somethingWentWrong"));
      }

      // Get signature
      const signature = await signMessageAsync({
        message: challenge?.data?.challenge?.text
      });

      // Auth account
      const auth = await authenticate({
        variables: { request: { id: challenge.data.challenge.id, signature } }
      });

      if (auth.data?.authenticate.__typename === "AuthenticationTokens") {
        const accessToken = auth.data?.authenticate.accessToken;
        const metadataUri = await uploadMetadata(
          accountMetadata({ name: username })
        );

        setOnboardingToken(accessToken);
        return await createAccountWithUsername({
          context: { headers: { "X-Access-Token": accessToken } },
          variables: {
            request: {
              metadataUri,
              username: {
                localName: username.toLowerCase(),
                namespace: HEY_USERNAME_NAMESPACE
              }
            }
          }
        });
      }

      return onError({ message: ERRORS.SomethingWentWrong });
    } catch (error) {
      onError(error);
    }
  };

  const disabled = !canCheck || !isAvailable || isSubmitting || isInvalid;
  const usernameField = form.register("username");

  const handleUsernameFocus = (event: FocusEvent<HTMLInputElement>) => {
    const target = event.currentTarget;
    window.requestAnimationFrame(() => {
      target.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "center"
      });
    });
  };

  return (
    <div className="space-y-4 md:space-y-5" translate="no">
      <SignupMessage />
      <Form
        className="space-y-4 pt-2 md:space-y-5 md:pt-3"
        form={form}
        onSubmit={async ({ username }) =>
          await handleSignup({ username: username.toLowerCase() })
        }
      >
        <div className="t-input-wrap mb-2 md:mb-5" ref={wrapRef}>
          <Input
            aria-describedby="signup-username-error"
            autoComplete="username"
            error={Boolean(errorMessage)}
            hideError
            label={t("auth.signup.usernameLabel")}
            placeholder={t("auth.signup.usernamePlaceholder")}
            prefix="@lens/"
            spellCheck={false}
            translate="no"
            wrapperClassName="t-input [&.is-error]:border-danger-500"
            {...usernameField}
            onChange={(event) => {
              usernameField.onChange(event);
              clearError();
            }}
            onFocus={handleUsernameFocus}
          />
          {/*
            One line under the field, always occupied and always speaking:
            the validation error, the green confirmation, the check in flight,
            or the rule. Before this, a three-character handle turned the field
            red while the sentence explaining why stayed hidden behind the
            shake animation's restored state.
          */}
          <div
            aria-live="polite"
            className="mt-2 min-h-5 text-sm"
            id="signup-username-error"
          >
            {errorMessage ? (
              <p className="text-danger-text">{errorMessage}</p>
            ) : canCheck && !isInvalid && isAvailable === true ? (
              <p className="flex items-center gap-1 text-success-text">
                <CheckIcon aria-hidden className="size-icon-sm" />
                <span>
                  {formatTranslation(t("auth.signup.availableHandle"), {
                    handle: usernameValue
                  })}
                </span>
              </p>
            ) : canCheck &&
              !isInvalid &&
              (isCheckPending || isCheckingAvailability) ? (
              <Caption className="flex items-center gap-1.5">
                <Spinner size="xs" />
                {t("auth.signup.checking")}
              </Caption>
            ) : (
              <Caption>
                {formatTranslation(t("auth.signup.usernameRules"), {
                  max: LENS_USERNAME_MAX_LENGTH,
                  min: LENS_USERNAME_MIN_LENGTH
                })}
              </Caption>
            )}
          </div>
          {suggestions.length > 0 ? (
            <div className="mt-2 space-y-1.5">
              <Caption>{t("auth.signup.suggestionsTitle")}</Caption>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map((suggestion) => (
                  <button
                    className="min-h-9 rounded-full border border-border-default bg-surface-raised px-3 font-medium text-brand-text text-sm transition-colors duration-150 ease-standard hover:border-border-strong hover:bg-surface-hover focus-visible:bg-surface-hover"
                    key={suggestion}
                    onClick={() => handleSuggestionSelect(suggestion)}
                    type="button"
                  >
                    @{suggestion}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <div className="sticky bottom-0 z-local -mx-1 bg-surface-raised/95 pt-2 pb-2 backdrop-blur-sm md:static md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
          <Button
            className="w-full"
            disabled={disabled}
            loading={isSubmitting}
            type="submit"
          >
            {t("auth.signup.submit")}
          </Button>
        </div>
      </Form>
    </div>
  );
};

export default ChooseUsername;
