import {
  MagnifyingGlassMinusIcon,
  MagnifyingGlassPlusIcon
} from "@heroicons/react/24/outline";
import { useEffect, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import Button from "@/components/Shared/UI/Button";
import Modal from "@/components/Shared/UI/Modal";
import RangeSlider from "@/components/Shared/UI/RangeSlider";
import cn from "@/helpers/cn";
import { useLocale } from "@/hooks/useLocale";
import {
  PROFILE_MEDIA_ASPECT,
  type ProfileMediaKind
} from "./useProfileMediaDraft";

const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

interface ProfileImageCropModalProps {
  kind: ProfileMediaKind | null;
  onApply: (area: Area) => Promise<void>;
  onCancel: () => void;
  src: string | null;
}

const ProfileImageCropModal = ({
  kind,
  onApply,
  onCancel,
  src
}: ProfileImageCropModalProps) => {
  const { t } = useLocale();
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(MIN_ZOOM);
  const [area, setArea] = useState<Area | null>(null);
  const [isApplying, setIsApplying] = useState(false);
  const isAvatar = kind === "avatar";

  // Every new image starts centred and unzoomed.
  useEffect(() => {
    if (src) {
      setCrop({ x: 0, y: 0 });
      setZoom(MIN_ZOOM);
      setArea(null);
      setIsApplying(false);
    }
  }, [src]);

  const handleApply = async () => {
    if (!area) {
      return;
    }

    setIsApplying(true);
    try {
      await onApply(area);
    } finally {
      setIsApplying(false);
    }
  };

  return (
    <Modal
      onClose={isApplying ? undefined : onCancel}
      show={Boolean(src && kind)}
      size={isAvatar ? "xs" : "md"}
      title={
        isAvatar
          ? t("settings.personalizePage.cropAvatar")
          : t("settings.personalizePage.cropCover")
      }
    >
      <div className="space-y-4 p-4 sm:p-5">
        <div
          className={cn(
            "relative w-full overflow-hidden rounded-control bg-black",
            isAvatar ? "aspect-square" : "h-56 sm:h-72"
          )}
        >
          {src && kind ? (
            <Cropper
              aspect={PROFILE_MEDIA_ASPECT[kind]}
              crop={crop}
              cropShape={isAvatar ? "round" : "rect"}
              image={src}
              maxZoom={MAX_ZOOM}
              minZoom={MIN_ZOOM}
              // A cover fills the frame's width, so the crop starts as wide
              // as the dialog instead of a thin band in the middle.
              objectFit={isAvatar ? "contain" : "horizontal-cover"}
              onCropChange={setCrop}
              onCropComplete={(_, pixels) => setArea(pixels)}
              onZoomChange={setZoom}
              showGrid={!isAvatar}
              zoom={zoom}
            />
          ) : null}
        </div>
        <p className="text-center text-sm text-text-secondary">
          {t("settings.personalizePage.cropHint")}
        </p>
        <div className="flex items-center gap-3">
          <MagnifyingGlassMinusIcon
            aria-hidden
            className="size-icon-md shrink-0 text-text-secondary"
          />
          <RangeSlider
            aria-label={t("settings.personalizePage.zoom")}
            disabled={isApplying}
            max={MAX_ZOOM}
            min={MIN_ZOOM}
            onValueChange={([value]) => setZoom(value ?? MIN_ZOOM)}
            step={0.05}
            value={[zoom]}
          />
          <MagnifyingGlassPlusIcon
            aria-hidden
            className="size-icon-md shrink-0 text-text-secondary"
          />
        </div>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            className="w-full sm:w-auto"
            disabled={isApplying}
            onClick={onCancel}
            outline
            type="button"
          >
            {t("settings.personalizePage.cancel")}
          </Button>
          <Button
            className="w-full sm:w-auto"
            disabled={isApplying || !area}
            loading={isApplying}
            onClick={() => void handleApply()}
            type="button"
          >
            {t("settings.personalizePage.apply")}
          </Button>
        </div>
      </div>
    </Modal>
  );
};

export default ProfileImageCropModal;
