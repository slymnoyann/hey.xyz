import { Button, WarningMessage } from "@/components/Shared/UI";
import { useLocale } from "@/hooks/useLocale";
import { useAuthModalStore } from "@/store/non-persisted/modal/useAuthModalStore";

/** Shown when the inbox still refuses the session after a token refresh. */
const ChatAuthPrompt = () => {
  const { t } = useLocale();
  const { setShowAuthModal } = useAuthModalStore();

  return (
    <div className="space-y-3 p-5">
      <WarningMessage
        message={t("messages.signInAgain")}
        title={t("messages.title")}
      />
      <Button onClick={() => setShowAuthModal(true, "login")} outline>
        {t("navbar.login")}
      </Button>
    </div>
  );
};

export default ChatAuthPrompt;
