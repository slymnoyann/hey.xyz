import LoginButton from "@/components/Shared/LoginButton";
import SignupButton from "@/components/Shared/Navbar/SignupButton";
import { useLocale } from "@/hooks/useLocale";
import type { TranslationKey } from "@/i18n/createTranslator";

interface HomeFeedAuthGateProps {
  messageKey: TranslationKey;
  titleKey: TranslationKey;
}

const HomeFeedAuthGate = ({ messageKey, titleKey }: HomeFeedAuthGateProps) => {
  const { t } = useLocale();

  return (
    <div className="mx-5 my-5 rounded-none border border-border-default p-8 text-center md:rounded-control">
      <p className="mb-4 font-semibold">{t(titleKey)}</p>
      <p className="mb-6 text-text-secondary">{t(messageKey)}</p>
      <div className="flex justify-center gap-x-2">
        <SignupButton surface="home_tab_gate" />
        <LoginButton outline showIcon={false} surface="home_tab_gate" />
      </div>
    </div>
  );
};

export default HomeFeedAuthGate;
