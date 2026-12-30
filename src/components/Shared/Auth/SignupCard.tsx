import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import Image from "@/components/Shared/UI/Image";
import { STATIC_IMAGES_URL } from "@/data/constants";
import { hapticSelection } from "@/helpers/haptics";
import { useLocale } from "@/hooks/useLocale";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";
import { useSignupStore } from "./Signup/signupStore";

const SignupCard = () => {
  const { t } = useLocale();
  const { setShowAuthModal } = useAuthModalStore();
  const { setScreen } = useSignupStore();

  const handleSignupClick = () => {
    hapticSelection();
    setScreen("choose");
    setShowAuthModal(true, "signup");
  };

  return (
    <Card className="space-y-4 p-5">
      <Image
        alt={t("auth.signup.successEmojiAlt")}
        className="mx-auto size-14"
        height={56}
        src={`${STATIC_IMAGES_URL}/emojis/dizzy.png`}
        width={56}
      />
      <div className="space-y-3 text-center">
        <div className="font-bold text-text-primary">
          {t("auth.signupCard.title")}
        </div>
        <div>
          <Button onClick={handleSignupClick}>
            {t("auth.signupCard.button")}
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default SignupCard;
