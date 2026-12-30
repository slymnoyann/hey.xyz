import { group } from "@lens-protocol/metadata";
import { useCallback, useMemo, useState } from "react";
import { z } from "zod";
import ProfileImageCropModal from "@/components/Shared/ProfileMedia/ProfileImageCropModal";
import ProfileMediaEditor from "@/components/Shared/ProfileMedia/ProfileMediaEditor";
import useProfileMediaDraft from "@/components/Shared/ProfileMedia/useProfileMediaDraft";
import Button from "@/components/Shared/UI/Button";
import { Form, useZodForm } from "@/components/Shared/UI/Form";
import Input from "@/components/Shared/UI/Input";
import TextArea from "@/components/Shared/UI/TextArea";
import { DEFAULT_AVATAR } from "@/data/constants";
import { Regex } from "@/data/regex";
import errorToast from "@/helpers/errorToast";
import { hapticSelection, hapticWarning } from "@/helpers/haptics";
import uploadMetadata from "@/helpers/uploadMetadata";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import { useCreateGroupMutation } from "@/indexer/generated";
import type { ApolloClientError } from "@/types/errors";
import { useCreateGroupStore } from "./CreateGroup";

const CreateGroupModal = () => {
  const { t } = useLocale();
  const { setScreen, setTransactionHash } = useCreateGroupStore();
  const media = useProfileMediaDraft();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const handleTransactionLifecycle = useTransactionLifecycle();

  const ValidationSchema = useMemo(
    () =>
      z.object({
        description: z.string().max(260, {
          message: t("groups.create.validation.descriptionMax")
        }),
        name: z
          .string()
          .transform((value) => value.trim())
          .pipe(
            z
              .string()
              .min(1, {
                message: t("groups.create.validation.nameMax")
              })
              .max(50, {
                message: t("groups.create.validation.nameMax")
              })
              .regex(Regex.groupNameLens, {
                message: t("groups.create.validation.namePattern")
              })
          )
      }),
    [t]
  );

  const form = useZodForm({
    schema: ValidationSchema
  });

  const onCompleted = (hash: string) => {
    setIsSubmitting(false);
    setTransactionHash(hash);
    setScreen("minting");
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    hapticWarning();
    errorToast(error);
  }, []);

  const [createGroup] = useCreateGroupMutation({
    onCompleted: async ({ createGroup }) => {
      if (createGroup.__typename === "CreateGroupResponse") {
        return onCompleted(createGroup.hash);
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: createGroup
      });
    },
    onError
  });

  const handleCreateGroup = async (data: z.infer<typeof ValidationSchema>) => {
    hapticSelection();
    setIsSubmitting(true);

    try {
      const metadataUri = await uploadMetadata(
        group({
          coverPicture: media.drafts.cover?.uri || undefined,
          description: data.description || undefined,
          icon: media.drafts.avatar?.uri || undefined,
          name: data.name
        })
      );

      return await createGroup({ variables: { request: { metadataUri } } });
    } catch (error) {
      // A failed metadata upload used to leave the button spinning for good.
      onError(error as ApolloClientError);
    }
  };

  return (
    <>
      <Form
        className="gap-4 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5"
        form={form}
        onSubmit={handleCreateGroup}
      >
        <ProfileMediaEditor
          avatarLabel={t("group.settings.changePhoto")}
          avatarSrc={media.drafts.avatar?.preview || DEFAULT_AVATAR}
          coverSrc={media.drafts.cover?.preview || null}
          disabled={isSubmitting}
          onPick={(kind, file) => void media.pickFile(kind, file)}
          onRemoveCover={media.removeCover}
          uploading={media.uploading}
        />
        <Input
          autoCapitalize="none"
          autoComplete="off"
          autoCorrect="off"
          className="min-h-11 px-4"
          enterKeyHint="next"
          label={t("groups.create.name")}
          placeholder={t("groups.create.namePlaceholder")}
          spellCheck={false}
          wrapperClassName="min-h-11"
          {...form.register("name")}
        />
        <TextArea
          className="min-h-[5.5rem]"
          enterKeyHint="done"
          label={t("groups.create.descriptionLabel")}
          placeholder={t("groups.create.descriptionPlaceholder")}
          rows={3}
          {...form.register("description")}
        />
        <Button
          className="flex w-full justify-center md:mt-1"
          disabled={isSubmitting || media.isUploading}
          loading={isSubmitting}
          type="submit"
        >
          {t("groups.create.button")}
        </Button>
      </Form>
      <ProfileImageCropModal
        kind={media.cropRequest?.kind ?? null}
        onApply={media.applyCrop}
        onCancel={media.cancelCrop}
        src={media.cropRequest?.src ?? null}
      />
    </>
  );
};

export default CreateGroupModal;
