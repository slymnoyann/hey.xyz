import { group as groupMetadata } from "@lens-protocol/metadata";
import { useCallback, useMemo, useRef, useState } from "react";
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
import { Regex } from "@/data/regex";
import cn from "@/helpers/cn";
import { NUMERIC_CLASS } from "@/helpers/designSystem";
import errorToast from "@/helpers/errorToast";
import getAvatar from "@/helpers/getAvatar";
import { SURFACE_INSET_CLASS } from "@/helpers/surfaceLayers";
import uploadMetadata from "@/helpers/uploadMetadata";
import { useLocale } from "@/hooks/useLocale";
import useTransactionLifecycle from "@/hooks/useTransactionLifecycle";
import {
  type GroupFragment,
  useSetGroupMetadataMutation
} from "@/indexer/generated";
import { useAccountStore } from "@/store/persisted/useAccountStore";
import type { ApolloClientError } from "@/types/errors";

const DESCRIPTION_MAX_LENGTH = 260;

interface PersonalizeSettingsFormProps {
  group: GroupFragment;
}

interface SavedGroupMedia {
  cover?: string;
  icon?: string;
}

const PersonalizeSettingsForm = ({ group }: PersonalizeSettingsFormProps) => {
  const { t } = useLocale();
  const { currentAccount } = useAccountStore();
  const ValidationSchema = useMemo(
    () =>
      z.object({
        description: z.string().max(DESCRIPTION_MAX_LENGTH, {
          message: t("group.settings.validation.descriptionMax")
        }),
        name: z
          .string()
          .max(100, { message: t("group.settings.validation.nameMax") })
          .regex(Regex.username, {
            message: t("group.settings.validation.namePattern")
          })
      }),
    [t]
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  // The group prop is not refetched after a save, so the page keeps what it
  // last saved itself as the starting point for the next change.
  const [saved, setSaved] = useState<SavedGroupMedia>({
    cover: group.metadata?.coverPicture || undefined,
    icon: group.metadata?.icon || undefined
  });
  // Read when the save lands, which can be a later render than the submit.
  const pendingRef = useRef<SavedGroupMedia | null>(null);
  const media = useProfileMediaDraft();
  const handleTransactionLifecycle = useTransactionLifecycle();

  const form = useZodForm({
    defaultValues: {
      description: group?.metadata?.description || "",
      name: group?.metadata?.name || ""
    },
    schema: ValidationSchema
  });

  const onCompleted = () => {
    setIsSubmitting(false);
    if (pendingRef.current) {
      setSaved(pendingRef.current);
      pendingRef.current = null;
    }
    form.reset(form.getValues());
    media.reset();
    toast.success(t("group.settings.updated"));
  };

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    pendingRef.current = null;
    errorToast(error);
  }, []);

  const [setGroupMetadata] = useSetGroupMetadataMutation({
    onCompleted: async ({ setGroupMetadata }) => {
      if (setGroupMetadata.__typename === "SetGroupMetadataResponse") {
        return onCompleted();
      }

      return await handleTransactionLifecycle({
        onCompleted,
        onError,
        transactionData: setGroupMetadata
      });
    },
    onError
  });

  const updateGroup = async (data: z.infer<typeof ValidationSchema>) => {
    if (!currentAccount) {
      toast.error(t("common.errors.signWallet"));
      return;
    }

    // undefined keeps the saved image; "" removes the cover.
    const next: SavedGroupMedia = {
      cover: media.drafts.cover
        ? media.drafts.cover.uri || undefined
        : saved.cover,
      icon: media.drafts.avatar?.uri || saved.icon
    };

    setIsSubmitting(true);
    pendingRef.current = next;

    try {
      const trimmedDescription = data.description.trim();
      const metadataUri = await uploadMetadata(
        groupMetadata({
          coverPicture: next.cover,
          description: trimmedDescription || undefined,
          icon: next.icon,
          name: data.name.trim()
        })
      );

      await setGroupMetadata({
        variables: { request: { group: group.address, metadataUri } }
      });
    } catch (error) {
      setIsSubmitting(false);
      pendingRef.current = null;
      errorToast(error as ApolloClientError);
    }
  };

  const savedCoverSources = saved.cover
    ? resolveCoverSources(saved.cover)
    : null;
  const coverSrc = media.drafts.cover
    ? media.drafts.cover.preview || null
    : savedCoverSources && !savedCoverSources.isDefaultCover
      ? savedCoverSources.desktopSrc
      : null;
  const avatarSrc =
    media.drafts.avatar?.preview ||
    getAvatar({ metadata: { icon: saved.icon } }, TRANSFORMS.AVATAR_BIG);
  const descriptionLength = form.watch("description")?.length ?? 0;
  const hasChanges =
    form.formState.isDirty ||
    Boolean(media.drafts.avatar || media.drafts.cover);

  return (
    <Card>
      <CardHeader
        icon={<BackButton path={`/g/${group.address}/settings`} />}
        title={t("group.settings.personalize")}
      />
      <Form
        className="space-y-5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:p-5"
        form={form}
        onSubmit={updateGroup}
      >
        <ProfileMediaEditor
          avatarLabel={t("group.settings.changePhoto")}
          avatarSrc={avatarSrc}
          coverSrc={coverSrc}
          disabled={isSubmitting}
          onPick={(kind, file) => void media.pickFile(kind, file)}
          onRemoveCover={media.removeCover}
          uploading={media.uploading}
        />
        <Input
          className="min-h-11 px-4"
          label={t("group.settings.name")}
          placeholder={t("group.settings.namePlaceholder")}
          type="text"
          wrapperClassName="min-h-11 bg-surface-raised"
          {...form.register("name")}
        />
        <div className="space-y-1">
          <TextArea
            className="min-h-[5.5rem] bg-surface-raised"
            label={t("group.settings.description")}
            placeholder={t("group.settings.descriptionPlaceholder")}
            rows={3}
            {...form.register("description")}
          />
          <div
            aria-hidden
            className={cn(
              "text-right text-xs",
              NUMERIC_CLASS,
              descriptionLength > DESCRIPTION_MAX_LENGTH
                ? "text-danger-600 dark:text-danger-400"
                : "text-text-secondary"
            )}
          >
            {descriptionLength}/{DESCRIPTION_MAX_LENGTH}
          </div>
        </div>
        <div className="border-border-default border-t pt-5" translate="no">
          <Input
            className="min-h-11 px-4 font-mono text-sm text-text-secondary"
            label={t("group.settings.groupAddress")}
            readOnly
            spellCheck={false}
            type="text"
            value={group.address}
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
