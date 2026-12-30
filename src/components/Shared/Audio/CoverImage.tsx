import { PhotoIcon } from "@heroicons/react/24/outline";
import type { ChangeEvent, Ref } from "react";
import { useCallback, useState } from "react";
import Image from "@/components/Shared/UI/Image";
import Spinner from "@/components/Shared/UI/Spinner";
import { TRANSFORMS } from "@/data/constants";
import imageKit from "@/helpers//imageKit";
import sanitizeDStorageUrl from "@/helpers//sanitizeDStorageUrl";
import cn from "@/helpers/cn";
import errorToast from "@/helpers/errorToast";
import { uploadFileToIPFS } from "@/helpers/uploadToIPFS";
import { useLocale } from "@/hooks/useLocale";
import type { ApolloClientError } from "@/types/errors";

interface CoverImageProps {
  cover: string;
  imageRef: Ref<HTMLImageElement>;
  isNew: boolean;
  setCover: (previewUri: string, url: string, mimeType: string) => void;
}

const CoverImage = ({
  cover,
  imageRef,
  isNew = false,
  setCover
}: CoverImageProps) => {
  const { t } = useLocale();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onError = useCallback((error: ApolloClientError) => {
    setIsSubmitting(false);
    errorToast(error);
  }, []);

  const onChange = async (event: ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.length) {
      try {
        setIsSubmitting(true);
        const file = event.target.files[0];
        const attachment = await uploadFileToIPFS(file);
        setCover(
          URL.createObjectURL(file),
          attachment.uri,
          file.type || "image/jpeg"
        );
      } catch (error) {
        onError(error as ApolloClientError);
      } finally {
        setIsSubmitting(false);
        event.target.value = "";
      }
    }
  };

  return (
    <div className="group relative flex-none overflow-hidden">
      <button
        aria-label={t("shared.audio.addCover")}
        className="flex outline-hidden"
        type="button"
      >
        <Image
          alt={`attachment-audio-cover-${cover}`}
          className="size-24 rounded-control object-cover md:size-40 md:rounded-none"
          draggable={false}
          height={160}
          onError={({ currentTarget }) => {
            currentTarget.src = cover ? sanitizeDStorageUrl(cover) : cover;
          }}
          ref={imageRef}
          src={
            cover
              ? imageKit(sanitizeDStorageUrl(cover), TRANSFORMS.ATTACHMENT)
              : cover
          }
          width={160}
        />
      </button>
      {isNew && (
        <label
          className={cn(
            { invisible: cover, visible: isSubmitting && !cover },
            "absolute top-0 grid size-24 cursor-pointer place-items-center bg-surface-inset backdrop-blur-lg group-hover:visible group-active:visible md:size-40"
          )}
        >
          {isSubmitting && !cover ? (
            <Spinner size="sm" />
          ) : (
            <div className="flex flex-col items-center text-sm opacity-60">
              <PhotoIcon className="size-icon-lg" />
              <span>{t("shared.audio.addCover")}</span>
            </div>
          )}
          <input
            accept=".png, .jpg, .jpeg, .svg"
            className="hidden w-full"
            onChange={onChange}
            type="file"
          />
        </label>
      )}
    </div>
  );
};

export default CoverImage;
