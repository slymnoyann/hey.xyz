import { type MouseEvent, useCallback } from "react";
import Button from "@/components/Shared/UI/Button";
import { STATIC_IMAGES_URL } from "@/data/constants";
import { trackFunnel } from "@/helpers/trackFunnel";
import { useLocale } from "@/hooks/useLocale";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useMobileDrawerModalStore } from "@/store/non-persisted/modal/useMobileDrawerModalStore";

interface LoginButtonProps {
  className?: string;
  isBig?: boolean;
  outline?: boolean;
  showIcon?: boolean;
  /** Where the button stands, for the signup funnel. */
  surface: string;
  title?: string;
}

const LoginButton = ({
  className = "",
  isBig = false,
  outline = false,
  showIcon = true,
  surface,
  title
}: LoginButtonProps) => {
  const { t } = useLocale();
  const { setShowAuthModal } = useAuthModalStore();
  const { setShow: setShowMobileDrawer } = useMobileDrawerModalStore();
  const buttonTitle = title ?? t("navbar.login");

  const handleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.stopPropagation();
      setShowMobileDrawer(false);
      trackFunnel("open_login", { surface });
      setShowAuthModal(true, "login");
    },
    [setShowAuthModal, setShowMobileDrawer, surface]
  );

  return (
    <Button
      className={className}
      icon={
        showIcon ? (
          <img
            alt={t("common.lensLogoAlt")}
            className="mr-0.5 h-3"
            height={12}
            src={`${STATIC_IMAGES_URL}/brands/lens.svg`}
            width={19}
          />
        ) : undefined
      }
      onClick={handleClick}
      outline={outline}
      size={isBig ? "lg" : "md"}
    >
      {buttonTitle}
    </Button>
  );
};

export default LoginButton;
