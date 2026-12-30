import WalletSelector from "@/components/Shared/Auth/WalletSelector";
import { useLocale } from "@/hooks/useLocale";

const WrongWallet = () => {
  const { t } = useLocale();

  return (
    <div className="space-y-3 p-4 sm:p-5">
      <div className="space-y-2">
        <h2 className="font-semibold text-sm text-text-primary">
          {t("settings.managerPage.wrongWalletTitle")}
        </h2>
        <p className="text-sm text-text-secondary">
          {t("settings.managerPage.wrongWalletDescription")}
        </p>
      </div>
      <WalletSelector />
    </div>
  );
};

export default WrongWallet;
