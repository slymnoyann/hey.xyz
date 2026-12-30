import type { ReactNode } from "react";
import { useSignupStore } from "@/components/Shared/Auth/Signup/signupStore";
import Button from "@/components/Shared/UI/Button";
import Card from "@/components/Shared/UI/Card";
import { Caption, H4, Text } from "@/components/Shared/UI/Typography";
import cn from "@/helpers/cn";
import type { GuestAuthIntent } from "@/helpers/guestAuthIntent";
import { trackFunnel } from "@/helpers/trackFunnel";
import { useLocale } from "@/hooks/useLocale";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";

interface GuestJoinCardProps {
  className?: string;
  /** One value sentence: what joining unlocks. */
  description?: string;
  /** Optional second line naming what the page offers. */
  points?: string;
  title?: string;
  /** The card is the whole page: its title is the page heading. */
  titleAs?: "h1" | "h2";
  icon?: ReactNode;
  intent?: GuestAuthIntent;
  /** Where the card stands, for the signup funnel. */
  surface?: string;
}

/**
 * One sign-in invitation, reused wherever a visitor meets a wall.
 *
 * The same card answers "what is this page" on a login wall and "why join" in
 * the sidebar, so a visitor reads one consistent invitation instead of four
 * differently worded prompts on one screen: a short value sentence, the primary
 * "Create account", and "Log in" for people who already have one.
 */
const GuestJoinCard = ({
  className,
  description,
  points,
  title,
  titleAs = "h2",
  icon,
  intent,
  surface = "sidebar"
}: GuestJoinCardProps) => {
  const { t } = useLocale();
  const { setShowAuthModal } = useAuthModalStore();
  const { setScreen } = useSignupStore();

  const handleSignup = () => {
    trackFunnel("open_signup", { surface });
    setScreen("choose");
    setShowAuthModal(true, "signup", intent);
  };

  const handleLogin = () => {
    trackFunnel("open_login", { surface });
    setShowAuthModal(true, "login", intent);
  };

  return (
    <Card className={cn("space-y-3 p-4", className)} variant="panel">
      {icon ? <div className="text-brand-500">{icon}</div> : null}
      <div className="space-y-1">
        <H4 as={titleAs}>{title ?? t("guest.join.title")}</H4>
        <Text className="text-text-secondary">
          {description ?? t("guest.join.description")}
        </Text>
        {points ? <Caption className="mt-1">{points}</Caption> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button className="min-w-0" onClick={handleSignup} size="md">
          {t("guest.join.signup")}
        </Button>
        <Button className="min-w-0" onClick={handleLogin} outline size="md">
          {t("guest.join.login")}
        </Button>
      </div>
    </Card>
  );
};

export default GuestJoinCard;
