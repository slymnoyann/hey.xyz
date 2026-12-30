import { CameraIcon, XMarkIcon } from "@heroicons/react/24/outline";
import { type DragEvent, type ReactNode, useRef, useState } from "react";
import Spinner from "@/components/Shared/UI/Spinner";
import { BRAND_COLOR, STATIC_IMAGES_URL } from "@/data/constants";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { useLocale } from "@/hooks/useLocale";
import {
  PROFILE_IMAGE_TYPES,
  type ProfileMediaKind
} from "./useProfileMediaDraft";

const ACCEPT = PROFILE_IMAGE_TYPES.join(",");
const VEIL_BUTTON_CLASS = cn(
  "inline-flex size-11 items-center justify-center rounded-full bg-black/50 text-white transition-colors duration-150 ease-standard hover:bg-black/70 disabled:opacity-50",
  FOCUS_RING_CLASS
);

interface DropTargetProps {
  children: ReactNode;
  className?: string;
  disabled: boolean;
  kind: ProfileMediaKind;
  onPick: (kind: ProfileMediaKind, file: File | undefined) => void;
}

/** Accepts an image dragged from the desktop and shows where it will land. */
const DropTarget = ({
  children,
  className,
  disabled,
  kind,
  onPick
}: DropTargetProps) => {
  const { t } = useLocale();
  const [isOver, setIsOver] = useState(false);
  const hasFiles = (event: DragEvent) =>
    Array.from(event.dataTransfer.types).includes("Files");

  return (
    <div
      className={cn("relative", className)}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsOver(false);
        }
      }}
      onDragOver={(event) => {
        if (disabled || !hasFiles(event)) {
          return;
        }
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
        setIsOver(true);
      }}
      onDrop={(event) => {
        if (disabled || !hasFiles(event)) {
          return;
        }
        event.preventDefault();
        setIsOver(false);
        onPick(kind, event.dataTransfer.files[0]);
      }}
    >
      {children}
      {isOver ? (
        <div className="pointer-events-none absolute inset-0 z-local flex items-center justify-center rounded-[inherit] bg-black/70 px-2 text-center font-semibold text-sm text-white ring-2 ring-brand-500 ring-inset">
          {t("settings.personalizePage.dropToUpload")}
        </div>
      ) : null}
    </div>
  );
};

interface ProfileMediaEditorProps {
  /** Names the photo button; a community's photo is not a profile photo. */
  avatarLabel?: string;
  avatarSrc: string;
  /** Resolved cover image; null shows the default pattern. */
  coverSrc: string | null;
  disabled?: boolean;
  onPick: (kind: ProfileMediaKind, file: File | undefined) => void;
  onRemoveCover: () => void;
  uploading: Record<ProfileMediaKind, boolean>;
}

/**
 * The top of the profile as it will look: cover with the photo over its
 * corner, each with a camera button (or a dropped file) to replace it.
 */
const ProfileMediaEditor = ({
  avatarLabel,
  avatarSrc,
  coverSrc,
  disabled = false,
  onPick,
  onRemoveCover,
  uploading
}: ProfileMediaEditorProps) => {
  const { t } = useLocale();
  const changeAvatarLabel =
    avatarLabel ?? t("settings.personalizePage.changeAvatar");
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

  const fileInput = (kind: ProfileMediaKind, ref: typeof avatarInputRef) => (
    <input
      accept={ACCEPT}
      className="hidden"
      disabled={disabled}
      onChange={(event) => {
        onPick(kind, event.target.files?.[0]);
        // Choosing the same file again should reopen the cropper.
        event.target.value = "";
      }}
      ref={ref}
      tabIndex={-1}
      type="file"
    />
  );

  return (
    <div className="space-y-2">
      <div className="relative">
        <DropTarget
          className="overflow-hidden rounded-panel"
          disabled={disabled}
          kind="cover"
          onPick={onPick}
        >
          <div className="aspect-[1350/400] w-full bg-surface-inset">
            {coverSrc ? (
              <img
                alt={t("common.croppedPreview.cover")}
                className="size-full object-cover"
                decoding="async"
                src={coverSrc}
              />
            ) : (
              <div
                aria-hidden
                className="size-full"
                style={{
                  backgroundColor: BRAND_COLOR,
                  backgroundImage: `url(${STATIC_IMAGES_URL}/patterns/2.svg)`,
                  backgroundRepeat: "repeat",
                  backgroundSize: "30%"
                }}
              />
            )}
          </div>
          <div className="absolute inset-0 flex items-center justify-center gap-3 bg-black/25">
            {uploading.cover ? (
              <span
                aria-label={t("settings.personalizePage.imageUploading")}
                className="inline-flex size-11 items-center justify-center rounded-full bg-black/50"
                role="img"
              >
                <Spinner className="text-white" size="xs" />
              </span>
            ) : (
              <>
                <button
                  aria-label={t("settings.personalizePage.changeCover")}
                  className={VEIL_BUTTON_CLASS}
                  disabled={disabled}
                  onClick={() => coverInputRef.current?.click()}
                  title={t("settings.personalizePage.changeCover")}
                  type="button"
                >
                  <CameraIcon aria-hidden className="size-icon-lg" />
                </button>
                {coverSrc ? (
                  <button
                    aria-label={t("settings.personalizePage.removeCover")}
                    className={VEIL_BUTTON_CLASS}
                    disabled={disabled}
                    onClick={onRemoveCover}
                    title={t("settings.personalizePage.removeCover")}
                    type="button"
                  >
                    <XMarkIcon aria-hidden className="size-icon-lg" />
                  </button>
                ) : null}
              </>
            )}
          </div>
          {fileInput("cover", coverInputRef)}
        </DropTarget>
        <DropTarget
          className="-mt-10 ml-4 size-24 rounded-avatar ring-4 ring-surface-raised sm:-mt-12 sm:size-28"
          disabled={disabled}
          kind="avatar"
          onPick={onPick}
        >
          <button
            aria-label={changeAvatarLabel}
            className={cn(
              "group relative block size-full overflow-hidden rounded-avatar bg-surface-inset",
              FOCUS_RING_CLASS
            )}
            disabled={disabled || uploading.avatar}
            onClick={() => avatarInputRef.current?.click()}
            title={changeAvatarLabel}
            type="button"
          >
            <img
              alt=""
              className="size-full object-cover"
              decoding="async"
              src={avatarSrc}
            />
            <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white transition-colors duration-150 ease-standard group-hover:bg-black/50">
              {uploading.avatar ? (
                <span
                  aria-label={t("settings.personalizePage.imageUploading")}
                  role="img"
                >
                  <Spinner className="text-white" size="xs" />
                </span>
              ) : (
                <span className="inline-flex size-11 items-center justify-center rounded-full bg-black/50">
                  <CameraIcon aria-hidden className="size-icon-lg" />
                </span>
              )}
            </span>
          </button>
          {fileInput("avatar", avatarInputRef)}
        </DropTarget>
      </div>
      <p className="text-text-secondary text-xs">
        {t("settings.personalizePage.imageHint")}
      </p>
    </div>
  );
};

export default ProfileMediaEditor;
