import { useSignupStore } from "@/components/Shared/Auth/Signup/signupStore";
import Button from "@/components/Shared/UI/Button";
import { trackFunnel } from "@/helpers/trackFunnel";
import { useLocale } from "@/hooks/useLocale";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useMobileDrawerModalStore } from "@/store/non-persisted/modal/useMobileDrawerModalStore";

interface SignupButtonProps {
  className?: string;
  /** Where the button stands, for the signup funnel. */
  surface: string;
}

const SignupButton = ({ className, surface }: SignupButtonProps) => {
  const { t } = useLocale();
  const { setShowAuthModal } = useAuthModalStore();
  const { setShow: setShowMobileDrawer } = useMobileDrawerModalStore();
  const { setScreen } = useSignupStore();

  return (
    <Button
      className={className}
      onClick={() => {
        setShowMobileDrawer(false);
        trackFunnel("open_signup", { surface });
        setScreen("choose");
        setShowAuthModal(true, "signup");
      }}
      size="md"
    >
      {t("guest.join.signup")}
    </Button>
  );
};

export default SignupButton;
