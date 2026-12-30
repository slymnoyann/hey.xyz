import {
  CheckIcon,
  ClipboardDocumentIcon,
  ShieldExclamationIcon
} from "@heroicons/react/24/outline";
import { useCallback, useState } from "react";
import { toast } from "sonner";
import { useAccount, useSignMessage } from "wagmi";
import Web3Gate from "@/components/Common/Providers/Web3Gate";
import BackButton from "@/components/Shared/BackButton";
import Skeleton from "@/components/Shared/Skeleton";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import CardHeader from "@/components/Shared/UI/CardHeader";
import { H6, Text } from "@/components/Shared/UI/Typography";
import cn from "@/helpers/cn";
import { SETTINGS_CARD_HEADER_TITLE_CLASS } from "@/helpers/designSystem";
import errorToast from "@/helpers/errorToast";
import { hapticSelection, hapticWarning } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { maskSecret } from "@/helpers/maskSecret";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import useCopyToClipboard from "@/hooks/useCopyToClipboard";
import useHandleWrongNetwork from "@/hooks/useHandleWrongNetwork";
import { useLocale } from "@/hooks/useLocale";
import {
  useAuthenticateMutation,
  useChallengeMutation
} from "@/indexer/generated";
import { hydrateAuthTokens } from "@/store/persisted/useAuthStore";
import type { ApolloClientError } from "@/types/errors";

interface TokenCopyButtonProps {
  label: string;
  value: string;
}

const TokenCopyButton = ({ label, value }: TokenCopyButtonProps) => {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);
  const copyValue = useCopyToClipboard(value, t("settings.common.copied"));

  const handleCopyToken = () => {
    hapticSelection();
    void copyValue();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      aria-label={`${label} — ${t("settings.developerPage.clickToCopy")}`}
      className={cn(
        "flex min-h-11 w-full cursor-pointer items-center justify-between gap-3 rounded-control px-3.5 py-2.5 text-left text-text-primary text-xs transition-colors duration-150 ease-standard hover:bg-surface-hover",
        SURFACE_INSET_CLASS,
        FOCUS_RING_CLASS
      )}
      onClick={handleCopyToken}
      type="button"
    >
      <H6 className="min-w-0 truncate font-mono">{maskSecret(value)}</H6>
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface-raised px-2.5 py-1 font-medium text-text-secondary text-xs">
        {copied ? (
          <CheckIcon aria-hidden className="size-icon-xs text-success-text" />
        ) : (
          <ClipboardDocumentIcon aria-hidden className="size-icon-xs" />
        )}
        <span>
          {copied
            ? t("settings.common.copied")
            : t("settings.developerPage.clickToCopy")}
        </span>
      </span>
    </button>
  );
};

const TokensReady = () => {
  const { t } = useLocale();
  const { accessToken, refreshToken } = hydrateAuthTokens();
  const [builderToken, setBuilderToken] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { address } = useAccount();
  const handleWrongNetwork = useHandleWrongNetwork();

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    hapticWarning();
    errorToast(error);
  }, []);

  const { signMessageAsync } = useSignMessage({
    mutation: { onError }
  });
  const [loadChallenge] = useChallengeMutation();
  const [authenticate] = useAuthenticateMutation();

  const handleGenerateBuilderToken = async () => {
    try {
      setIsSubmitting(true);
      await handleWrongNetwork();

      const challenge = await loadChallenge({
        variables: { request: { builder: { address } } }
      });

      if (!challenge?.data?.challenge?.text) {
        return toast.error(t("common.errors.somethingWentWrong"));
      }

      const signature = await signMessageAsync({
        message: challenge?.data?.challenge?.text
      });

      const auth = await authenticate({
        variables: { request: { id: challenge.data.challenge.id, signature } }
      });

      if (auth.data?.authenticate.__typename === "AuthenticationTokens") {
        setBuilderToken(auth.data?.authenticate.accessToken);
      }
    } catch (error) {
      errorToast(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <CardHeader
        icon={<BackButton path="/settings" />}
        title={t("settings.developer")}
        titleAs="h1"
        titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
      />
      <div className="m-4 space-y-5 sm:m-5">
        <div
          className="flex items-start gap-2.5 rounded-control bg-warning-50 px-3.5 py-3 text-warning-text text-xs leading-relaxed dark:bg-warning-900/35"
          role="note"
        >
          <ShieldExclamationIcon
            aria-hidden
            className="mt-0.5 size-icon-sm shrink-0"
          />
          <p>{t("settings.developerPage.securityWarning")}</p>
        </div>
        <div className="flex flex-col gap-y-2">
          <Text className="font-semibold">
            {t("settings.developerPage.accessToken")}
          </Text>
          {accessToken ? (
            <TokenCopyButton
              label={t("settings.developerPage.accessToken")}
              value={accessToken}
            />
          ) : null}
        </div>
        <div className="flex flex-col gap-y-2">
          <Text className="font-semibold">
            {t("settings.developerPage.refreshToken")}
          </Text>
          {refreshToken ? (
            <TokenCopyButton
              label={t("settings.developerPage.refreshToken")}
              value={refreshToken}
            />
          ) : null}
        </div>
        <div className="flex flex-col gap-y-2">
          <Text className="font-semibold">
            {t("settings.developerPage.builderToken")}
          </Text>
          <Button
            className="w-full sm:w-auto"
            disabled={isSubmitting}
            loading={isSubmitting}
            onClick={() => {
              hapticSelection();
              void handleGenerateBuilderToken();
            }}
          >
            {t("settings.developerPage.generateBuilderToken")}
          </Button>
          {builderToken ? (
            <TokenCopyButton
              label={t("settings.developerPage.builderToken")}
              value={builderToken}
            />
          ) : null}
        </div>
      </div>
    </Card>
  );
};

const Tokens = () => {
  const { t } = useLocale();

  return (
    <Web3Gate
      fallback={
        <Card>
          <CardHeader
            icon={<BackButton path="/settings" />}
            title={t("settings.developerPage.title")}
            titleAs="h1"
            titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
          />
          <div aria-busy="true" className="m-4 space-y-5 sm:m-5">
            <Skeleton className="h-12 w-full rounded-control" />
            <div className="space-y-2">
              <Skeleton className="h-4 w-36 rounded" />
              <Skeleton className="h-11 w-full rounded-control" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-36 rounded" />
              <Skeleton className="h-11 w-full rounded-control" />
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-40 rounded" />
              <Skeleton className="h-10 w-44 rounded-full" />
            </div>
          </div>
        </Card>
      }
    >
      <TokensReady />
    </Web3Gate>
  );
};

export default Tokens;
