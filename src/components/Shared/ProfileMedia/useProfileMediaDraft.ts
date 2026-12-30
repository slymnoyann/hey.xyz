import { useCallback, useRef, useState } from "react";
import type { Area } from "react-easy-crop";
import { toast } from "sonner";
import uploadCroppedImage, { readFile } from "@/helpers/accountPictureUtils";
import getCroppedImg from "@/helpers/cropUtils";
import { useLocale } from "@/hooks/useLocale";

export type ProfileMediaKind = "avatar" | "cover";

/** Images the crop dialog can open; GIFs are cropped to their first frame. */
export const PROFILE_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp"
] as const;
export const PROFILE_IMAGE_MAX_BYTES = 20 * 1024 * 1024;

export const PROFILE_MEDIA_ASPECT: Record<ProfileMediaKind, number> = {
  avatar: 1,
  cover: 1350 / 400
};

/** Largest width uploaded: the profile shows covers up to 2016px (COVER_2X). */
const MAX_OUTPUT_WIDTH: Record<ProfileMediaKind, number> = {
  avatar: 1000,
  cover: 2016
};

export type ProfileImageProblem = "tooLarge" | "unsupported";

export const checkProfileImage = (
  file: Pick<File, "size" | "type">
): ProfileImageProblem | null => {
  if (!(PROFILE_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return "unsupported";
  }

  if (file.size > PROFILE_IMAGE_MAX_BYTES) {
    return "tooLarge";
  }

  return null;
};

/**
 * A change to the profile photo or cover that is not saved yet. `preview` is
 * what the page shows; `uri` is the uploaded file, undefined while the upload
 * runs and "" for a removed cover.
 */
export interface ProfileMediaDraft {
  preview: string;
  uri?: string;
}

interface CropRequest {
  kind: ProfileMediaKind;
  src: string;
}

/**
 * Picking, cropping and uploading the profile photo and cover, kept apart
 * from saving: images upload as soon as they are cropped, and the account
 * metadata is written once, with the text fields, when the form is saved.
 */
const useProfileMediaDraft = () => {
  const { t } = useLocale();
  const [drafts, setDrafts] = useState<
    Partial<Record<ProfileMediaKind, ProfileMediaDraft>>
  >({});
  const [uploading, setUploading] = useState<Record<ProfileMediaKind, boolean>>(
    { avatar: false, cover: false }
  );
  const [cropRequest, setCropRequest] = useState<CropRequest | null>(null);
  // A newer pick for the same slot wins over an upload still in flight.
  const tokens = useRef<Record<ProfileMediaKind, number>>({
    avatar: 0,
    cover: 0
  });

  const pickFile = useCallback(
    async (kind: ProfileMediaKind, file: File | null | undefined) => {
      if (!file) {
        return;
      }

      const problem = checkProfileImage(file);
      if (problem) {
        toast.error(
          problem === "tooLarge"
            ? t("settings.personalizePage.imageTooLarge")
            : t("settings.personalizePage.imageUnsupported")
        );
        return;
      }

      setCropRequest({ kind, src: await readFile(file) });
    },
    [t]
  );

  const cancelCrop = useCallback(() => setCropRequest(null), []);

  const applyCrop = useCallback(
    async (area: Area) => {
      if (!cropRequest) {
        return;
      }

      const { kind, src } = cropRequest;
      const token = ++tokens.current[kind];
      const previous = drafts[kind];

      try {
        const canvas = await getCroppedImg(src, area, MAX_OUTPUT_WIDTH[kind]);
        if (!canvas) {
          throw new Error("crop failed");
        }

        setCropRequest(null);
        setDrafts((current) => ({
          ...current,
          [kind]: { preview: canvas.toDataURL("image/webp", 0.9) }
        }));
        setUploading((current) => ({ ...current, [kind]: true }));

        const uri = await uploadCroppedImage(canvas);
        if (tokens.current[kind] !== token) {
          return;
        }

        setDrafts((current) => {
          const draft = current[kind];
          return draft ? { ...current, [kind]: { ...draft, uri } } : current;
        });
      } catch {
        if (tokens.current[kind] !== token) {
          return;
        }

        setCropRequest(null);
        setDrafts((current) => ({ ...current, [kind]: previous }));
        toast.error(t("settings.personalizePage.imageUploadFailed"));
      } finally {
        if (tokens.current[kind] === token) {
          setUploading((current) => ({ ...current, [kind]: false }));
        }
      }
    },
    [cropRequest, drafts, t]
  );

  const removeCover = useCallback(() => {
    tokens.current.cover++;
    setUploading((current) => ({ ...current, cover: false }));
    setDrafts((current) => ({ ...current, cover: { preview: "", uri: "" } }));
  }, []);

  const reset = useCallback(() => {
    tokens.current.avatar++;
    tokens.current.cover++;
    setDrafts({});
    setUploading({ avatar: false, cover: false });
  }, []);

  return {
    applyCrop,
    cancelCrop,
    cropRequest,
    drafts,
    isUploading: uploading.avatar || uploading.cover,
    pickFile,
    removeCover,
    reset,
    uploading
  };
};

export default useProfileMediaDraft;
