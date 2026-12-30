import { ClipboardDocumentIcon } from "@heroicons/react/24/outline";
import { account as accountMetadata } from "@lens-protocol/metadata";
import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";
import { z } from "zod";
import BackButton from "@/components/Shared/BackButton";
import { resolveCoverSources } from "@/components/Shared/Cover";
import ProfileImageCropModal from "@/components/Shared/ProfileMedia/ProfileImageCropModal";
import ProfileMediaEditor from "@/components/Shared/ProfileMedia/ProfileMediaEditor";
import useProfileMediaDraft from "@/components/Shared/ProfileMedia/useProfileMediaDraft";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import CardHeader from "@/components/Shared/UI/CardHeader";
import { Form, useZodForm } from "@/components/Shared/UI/Form";
import Input from "@/components/Shared/UI/Input";
import TextArea from "@/components/Shared/UI/TextArea";
import { TRANSFORMS } from "@/data/constants";
import { ERRORS } from "@/data/errors";
import { Regex } from "@/data/regex";
import cn from "@/helpers/cn";
import {
  NUMERIC_CLASS,
  SETTINGS_CARD_HEADER_TITLE_CLASS
} from "@/helpers/designSystem";
import errorToast from "@/helpers/errorToast";
import { sanitizeDisplayName } from "@/helpers/getAccount";
import getAccountAttribute from "@/helpers/getAccountAttribute";
import getAvatar from "@/helpers/getAvatar";
import {
  hapticSelection,
  hapticSuccess,
  hapticWarning
} from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import prepareAccountMetadata from "@/helpers/prepareAccountMetadata";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import uploadMetadata from "@/helpers/uploadMetadata";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import useWaitForTransactionToComplete from "@/hooks/useWaitForTransactionToComplete";
import type { createTranslator } from "@/i18n/createTranslator";
import { translateErrorMessage } from "@/i18n/translateErrorMessage";
import {
  useMeLazyQuery,
  useSetAccountMetadataMutation
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

const BIO_MAX_LENGTH = 260;

const createValidationSchema = (t: ReturnType<typeof createTranslator>) =>
  z.object({
    bio: z.string().max(BIO_MAX_LENGTH, {
      message: t("settings.personalizePage.validation.bioMax")
    }),
    location: z.string().max(100, {
      message: t("settings.personalizePage.validation.locationMax")
    }),
    name: z
      .string()
      .max(100, {
        message: t("settings.personalizePage.validation.nameMax")
      })
      .regex(Regex.accountNameValidator, {
        message: t("settings.personalizePage.validation.nameSymbols")
      })
      .refine((name) => !Regex.accountNamePlaceholderGlyphs.test(name), {
        message: t("settings.personalizePage.validation.nameSymbols")
      }),
    website: z.union([
      z.string().regex(Regex.url, {
        message: t("settings.personalizePage.validation.invalidWebsite")
      }),
      z.string().max(0)
    ]),
    x: z.string().max(100, {
      message: t("settings.personalizePage.validation.xMax")
    })
  });

const PersonalizeSettingsForm = () => {
  const { t } = useLocale();
  const { currentAccount, setCurrentAccount } = useAccountStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const media = useProfileMediaDraft();
  const handleTransactionLifecycle = useTransactionLifecycle();
  const waitForTransactionToComplete = useWaitForTransactionToComplete();
  const [getCurrentAccountDetails] = useMeLazyQuery({
    fetchPolicy: "no-cache"
  });

  const validationSchema = useMemo(() => createValidationSchema(t), [t]);

  const form = useZodForm({
    defaultValues: {
      bio: currentAccount?.metadata?.bio || "",
      location: getAccountAttribute(
        "location",
        currentAccount?.metadata?.attributes
      ),
      name: sanitizeDisplayName(currentAccount?.metadata?.name) || "",
      website: getAccountAttribute(
        "website",
        currentAccount?.metadata?.attributes
      ),
      x: getAccountAttribute(
        "x",
        currentAccount?.metadata?.attributes
      )?.replace(/(https:\/\/)?x\.com\//, "")
    },
    schema: validationSchema
  });

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    hapticWarning();
    errorToast(error);
  }, []);

  const refreshAccount = async () => {
    const accountData = await getCurrentAccountDetails();
    const updatedAccount = accountData?.data?.me.loggedInAs.account;
    if (updatedAccount) {
      setCurrentAccount(updatedAccount);
    }
  };

  const onCompleted = async (hash: string) => {
    try {
      await waitForTransactionToComplete(hash, { onIndexed: refreshAccount });
      // What was just saved is the new starting point.
      form.reset(form.getValues());
      media.reset();
      toast.success(t("settings.personalizePage.accountUpdated"));
      hapticSuccess();
    } catch (error) {
      onError(error as ApolloClientError);
      return;
    } finally {
      setIsSubmitting(false);
    }
  };

  const [setAccountMetadata] = useSetAccountMetadataMutation({
    onCompleted: async ({ setAccountMetadata }) => {
      if (setAccountMetadata.__typename === "SetAccountMetadataResponse") {
        return onCompleted(setAccountMetadata.hash);
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: setAccountMetadata
      });
    },
    onError
  });

  const updateAccount = async (
    data: z.infer<ReturnType<typeof createValidationSchema>>
  ) => {
    if (!currentAccount) {
      toast.error(t("common.errors.signWallet"));
      return;
    }

    setIsSubmitting(true);
    hapticSelection();
    try {
      umami.track("update_profile");
      const preparedAccountMetadata = prepareAccountMetadata(currentAccount, {
        attributes: {
          location: data.location,
          website: data.website,
          x: data.x
        },
        bio: data.bio,
        // undefined keeps the saved image; "" removes the cover.
        coverPicture: media.drafts.cover?.uri,
        name: data.name,
        picture: media.drafts.avatar?.uri
      });
      const metadataUri = await uploadMetadata(
        accountMetadata(preparedAccountMetadata)
      );

      await setAccountMetadata({
        variables: { request: { metadataUri } }
      });
    } catch (error) {
      setIsSubmitting(false);
      const message =
        error instanceof Error ? error.message : ERRORS.SomethingWentWrong;
      toast.error(translateErrorMessage(message));
    }
  };

  const handleCopyAddress = useCallback(() => {
    if (!currentAccount?.address) {
      return;
    }

    hapticSelection();
    void navigator.clipboard
      .writeText(currentAccount.address)
      .then(() => {
        toast.success(t("wallet.addressCopied"));
      })
      .catch(() => {
        toast.error(t("wallet.addressCopyFailed"));
      });
  }, [currentAccount?.address, t]);

  const savedCover = currentAccount?.metadata?.coverPicture;
  const savedCoverSources = savedCover ? resolveCoverSources(savedCover) : null;
  const coverSrc = media.drafts.cover
    ? media.drafts.cover.preview || null
    : savedCoverSources && !savedCoverSources.isDefaultCover
      ? savedCoverSources.desktopSrc
      : null;
  const avatarSrc =
    media.drafts.avatar?.preview ||
    getAvatar(currentAccount, TRANSFORMS.AVATAR_BIG);
  const bioLength = form.watch("bio")?.length ?? 0;
  const hasChanges =
    form.formState.isDirty ||
    Boolean(media.drafts.avatar || media.drafts.cover);

  return (
    <Card>
      <CardHeader
        icon={<BackButton path="/settings" />}
        title={t("settings.personalizePage.title")}
        titleAs="h1"
        titleClassName={SETTINGS_CARD_HEADER_TITLE_CLASS}
      />
      <Form
        className="space-y-5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5"
        form={form}
        onSubmit={updateAccount}
      >
        <ProfileMediaEditor
          avatarSrc={avatarSrc}
          coverSrc={coverSrc}
          disabled={isSubmitting}
          onPick={(kind, file) => void media.pickFile(kind, file)}
          onRemoveCover={media.removeCover}
          uploading={media.uploading}
        />
        <Input
          autoComplete="name"
          className="min-h-11 px-4"
          label={t("settings.personalizePage.name")}
          placeholder={t("settings.personalizePage.namePlaceholder")}
          type="text"
          wrapperClassName="min-h-11 bg-surface-raised"
          {...form.register("name")}
        />
        <div className="space-y-1">
          <TextArea
            autoComplete="off"
            className="min-h-[5.5rem] bg-surface-raised"
            label={t("settings.personalizePage.bio")}
            placeholder={t("settings.personalizePage.bioPlaceholder")}
            rows={5}
            {...form.register("bio")}
          />
          <div
            aria-hidden
            className={cn(
              "text-right text-xs",
              NUMERIC_CLASS,
              bioLength > BIO_MAX_LENGTH
                ? "text-danger-600 dark:text-danger-400"
                : "text-text-secondary"
            )}
          >
            {bioLength}/{BIO_MAX_LENGTH}
          </div>
        </div>
        <Input
          autoComplete="address-level2"
          className="min-h-11 px-4"
          label={t("settings.personalizePage.location")}
          placeholder={t("settings.personalizePage.locationPlaceholder")}
          type="text"
          wrapperClassName="min-h-11 bg-surface-raised"
          {...form.register("location")}
        />
        <Input
          autoComplete="url"
          className="min-h-11 px-4"
          inputMode="url"
          label={t("settings.personalizePage.website")}
          placeholder={t("settings.personalizePage.websitePlaceholder")}
          type="url"
          wrapperClassName="min-h-11 bg-surface-raised"
          {...form.register("website")}
        />
        <Input
          autoComplete="off"
          className="min-h-11 px-4"
          label={t("settings.personalizePage.x")}
          placeholder={t("settings.personalizePage.xPlaceholder")}
          prefix="https://x.com"
          spellCheck={false}
          type="text"
          wrapperClassName="min-h-11 bg-surface-raised"
          {...form.register("x")}
        />
        <div className="border-border-default border-t pt-5" translate="no">
          <Input
            className="min-h-11 px-4 font-mono text-sm text-text-secondary"
            iconRight={
              <button
                aria-label={t("wallet.copyAddressLabel")}
                className={`inline-flex size-8 items-center justify-center rounded-full text-text-secondary transition-colors duration-150 ease-standard hover:bg-surface-hover hover:text-text-primary ${FOCUS_RING_CLASS}`}
                onClick={handleCopyAddress}
                title={t("wallet.copyAddressLabel")}
                type="button"
              >
                <ClipboardDocumentIcon
                  aria-hidden
                  className="size-icon-sm shrink-0"
                />
              </button>
            }
            label={t("settings.personalizePage.accountAddress")}
            readOnly
            spellCheck={false}
            type="text"
            value={currentAccount?.address ?? ""}
            wrapperClassName={`min-h-11 ${SURFACE_INSET_CLASS}`}
          />
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          {hasChanges && !isSubmitting ? (
            <p
              aria-live="polite"
              className="flex items-center gap-2 text-sm text-text-secondary"
            >
              <span
                aria-hidden
                className="size-2 shrink-0 rounded-full bg-brand-500"
              />
              {t("settings.personalizePage.unsavedChanges")}
            </p>
          ) : null}
          <Button
            className="w-full sm:w-auto"
            disabled={isSubmitting || media.isUploading || !hasChanges}
            loading={isSubmitting}
            type="submit"
          >
            {t("settings.common.save")}
          </Button>
        </div>
      </Form>
      <ProfileImageCropModal
        kind={media.cropRequest?.kind ?? null}
        onApply={media.applyCrop}
        onCancel={media.cancelCrop}
        src={media.cropRequest?.src ?? null}
      />
    </Card>
  );
};

export default PersonalizeSettingsForm;
