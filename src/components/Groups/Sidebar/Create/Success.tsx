import { useEffect, useRef } from "react";
import { useNavigate } from "react-router";
import Button from "@/components/Shared/UI/Button";
import Image from "@/components/Shared/UI/Image";
import { Caption } from "@/components/Shared/UI/Typography";
import { STATIC_IMAGES_URL } from "@/data/constants";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import { useCreateGroupStore } from "./CreateGroup";

const SUCCESS_REDIRECT_MS = 3000;

const Success = () => {
  const { t } = useLocale();
  const navigate = useNavigate();
  const { groupAddress, setScreen } = useCreateGroupStore();
  const timeoutRef = useRef<number | undefined>(undefined);

  const handleGoToCommunity = () => {
    if (!groupAddress) {
      return;
    }

    if (timeoutRef.current !== undefined) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = undefined;
    }

    hapticSelection();
    navigate(`/g/${groupAddress}`);
    setScreen("details");
  };

  useEffect(() => {
    if (!groupAddress) {
      return;
    }

    timeoutRef.current = window.setTimeout(() => {
      navigate(`/g/${groupAddress}`);
      setScreen("details");
    }, SUCCESS_REDIRECT_MS);

    return () => {
      if (timeoutRef.current !== undefined) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, [groupAddress, navigate, setScreen]);

  return (
    <div className="flex min-h-48 flex-col items-center justify-center px-4 py-6 sm:min-h-56 sm:px-5 md:py-8">
      <Image
        alt={t("groups.create.successEmojiAlt")}
        className="size-14"
        height={56}
        src={`${STATIC_IMAGES_URL}/emojis/dizzy.png`}
        width={56}
      />
      <p className="mt-4 max-w-sm text-pretty text-center text-sm text-text-secondary leading-relaxed">
        {t("groups.create.successDescription")}
      </p>
      <Caption className="mt-2 text-center">
        {t("groups.create.redirecting")}
      </Caption>
      <Button
        className="mt-6 w-full max-w-sm"
        onClick={handleGoToCommunity}
        type="button"
      >
        {t("common.view")}
      </Button>
    </div>
  );
};

export default Success;
