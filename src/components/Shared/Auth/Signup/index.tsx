import { useEffect } from "react";
import { useAccount } from "wagmi";
import AuthMessage from "@/components/Shared/Auth/AuthMessage";
import WalletSelector from "@/components/Shared/Auth/WalletSelector";
import { trackFunnel } from "@/helpers/trackFunnel";
import { useLocale } from "@/hooks/useLocale";
import ChooseUsername from "./ChooseUsername";
import Minting from "./Minting";
import Success from "./Success";
import { useSignupStore } from "./signupStore";

export { useSignupStore } from "./signupStore";

const Signup = () => {
  const { t } = useLocale();
  const { screen } = useSignupStore();
  const { connector: activeConnector } = useAccount();

  const step = activeConnector?.id ? screen : "wallet";

  useEffect(() => {
    trackFunnel("signup_step", { step });
  }, [step]);

  if (!activeConnector?.id) {
    if (screen === "choose") {
      return <WalletSelector />;
    }

    return (
      <div className="space-y-4" translate="no">
        <AuthMessage
          description={t("auth.signup.reconnectDescription")}
          title={t("auth.signup.reconnectTitle")}
        />
        <WalletSelector />
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {screen === "choose" ? (
        <ChooseUsername />
      ) : screen === "minting" ? (
        <Minting />
      ) : (
        <Success />
      )}
    </div>
  );
};

export default Signup;
