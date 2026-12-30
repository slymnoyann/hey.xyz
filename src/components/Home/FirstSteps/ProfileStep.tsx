import { CameraIcon } from "@heroicons/react/24/outline";
import { account as accountMetadata } from "@lens-protocol/metadata";
import { useCallback, useRef, useState } from "react";
import { toast } from "sonner";
import ProfileImageCropModal from "@/components/Shared/ProfileMedia/ProfileImageCropModal";
import useProfileMediaDraft, {
  PROFILE_IMAGE_TYPES
} from "@/components/Shared/ProfileMedia/useProfileMediaDraft";
import { AvatarImage } from "@/components/Shared/UI/Image";
import TextArea from "@/components/Shared/UI/TextArea";
import { ERRORS } from "@/data/errors";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection, hapticWarning } from "@/helpers/haptics";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import prepareAccountMetadata from "@/helpers/prepareAccountMetadata";
import uploadMetadata from "@/helpers/uploadMetadata";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import useWaitForTransactionToComplete from "@/hooks/useWaitForTransactionToComplete";
import { translateErrorMessage } from "@/i18n/translateErrorMessage";
import {
  useMeLazyQuery,
  useSetAccountMetadataMutation
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";
import StepFooter from "./StepFooter";

const BIO_MAX_LENGTH = 260;
const ACCEPT = PROFILE_IMAGE_TYPES.join(",");

/**
 * Photo and bio in place: the same metadata write as Settings › Personalize,
 * limited to the two fields, so a new account never leaves the dialog.
 */
const ProfileStep = ({
  onNext,
  onSkip
}: {
  onNext: () => void;
  onSkip: () => void;
}) => {
  const { t } = useLocale();
  const { currentAccount, setCurrentAccount } = useAccountStore();
  const media = useProfileMediaDraft();
  const savedBio = currentAccount?.metadata?.bio ?? "";
  const [bio, setBio] = useState(savedBio);
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const handleTransactionLifecycle = useTransactionLifecycle();
  const waitForTransactionToComplete = useWaitForTransactionToComplete();
  const [getCurrentAccountDetails] = useMeLazyQuery({
    fetchPolicy: "no-cache"
  });

  const hasChanges = Boolean(media.drafts.avatar) || bio.trim() !== savedBio;
  const needsPhoto = !media.drafts.avatar && !currentAccount?.metadata?.picture;

  const onError = useCallback((error: ApolloClientError) => {
    setIsSaving(false);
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
      setIsSaving(false);
      onNext();
    } catch (error) {
      onError(error as ApolloClientError);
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

  const handleContinue = async () => {
    if (!hasChanges) {
      onNext();
      return;
    }

    if (!currentAccount) {
      toast.error(t("common.errors.signWallet"));
      return;
    }

    setIsSaving(true);
    hapticSelection();

    try {
      umami.track("update_profile", { source: "first_steps" });
      const metadataUri = await uploadMetadata(
        accountMetadata(
          prepareAccountMetadata(currentAccount, {
            // Empty: saved location, website and X stay as they are.
            attributes: {},
            bio: bio.trim(),
            picture: media.drafts.avatar?.uri
          })
        )
      );

      await setAccountMetadata({ variables: { request: { metadataUri } } });
    } catch (error) {
      setIsSaving(false);
      const message =
        error instanceof Error ? error.message : ERRORS.SomethingWentWrong;
      toast.error(translateErrorMessage(message));
    }
  };

  const avatarSrc =
    media.drafts.avatar?.preview ??
    (currentAccount ? getAvatar(currentAccount) : "");

  return (
    <>
      <div className="space-y-5 px-5 pb-5 sm:px-6">
        <div className="flex flex-col items-center gap-3">
          <button
            aria-label={t("home.firstSteps.addPhoto")}
            className={cn(
              "group relative size-24 overflow-hidden rounded-avatar",
              FOCUS_RING_CLASS
            )}
            disabled={isSaving}
            onClick={() => inputRef.current?.click()}
            type="button"
          >
            <AvatarImage
              alt=""
              className="size-24 rounded-avatar border border-border-default bg-surface-inset object-cover"
              height={96}
              src={avatarSrc}
              width={96}
            />
            <span
              aria-hidden
              className="absolute inset-0 flex items-center justify-center bg-black/25 text-white opacity-90 transition-opacity duration-150 ease-standard group-hover:opacity-100"
            >
              <CameraIcon className="size-icon-lg" />
            </span>
          </button>
          <input
            accept={ACCEPT}
            className="hidden"
            onChange={(event) => {
              void media.pickFile("avatar", event.target.files?.[0]);
              event.target.value = "";
            }}
            ref={inputRef}
            tabIndex={-1}
            type="file"
          />
        </div>
        <TextArea
          disabled={isSaving}
          label={t("settings.personalizePage.bio")}
          maxLength={BIO_MAX_LENGTH}
          onChange={(event) => setBio(event.target.value)}
          placeholder={t("settings.personalizePage.bioPlaceholder")}
          rows={3}
          value={bio}
        />
      </div>
      {/* With no photo yet, the main button is the photo picker itself. */}
      <StepFooter
        continueDisabled={media.isUploading}
        continueLabel={needsPhoto ? t("home.firstSteps.addPhoto") : undefined}
        loading={isSaving}
        onContinue={() => {
          if (needsPhoto) {
            inputRef.current?.click();
            return;
          }

          void handleContinue();
        }}
        onSkip={onSkip}
      />
      {/* Rendered inside the wizard's panel so the nested dialog stays live. */}
      <ProfileImageCropModal
        kind={media.cropRequest?.kind ?? null}
        onApply={media.applyCrop}
        onCancel={media.cancelCrop}
        src={media.cropRequest?.src ?? null}
      />
    </>
  );
};

export default ProfileStep;
