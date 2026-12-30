import type { Connector } from "wagmi";
import { STATIC_IMAGES_URL } from "@/data/constants";
import type { TranslationKey } from "@/i18n/createTranslator";

interface WalletDetails {
  logo: string;
  nameKey: TranslationKey | null;
}

const WALLET_LOGOS: Record<string, string> = {
  injected: `${STATIC_IMAGES_URL}/wallets/wallet.svg`,
  walletConnect: `${STATIC_IMAGES_URL}/wallets/walletconnect.svg`
};

const WALLET_NAME_KEYS: Record<string, TranslationKey> = {
  injected: "auth.wallet.browser",
  walletConnect: "auth.wallet.walletConnect"
};

const getConnectorWalletDetails = (
  connector: Pick<Connector, "icon" | "id" | "name">
): WalletDetails => {
  const logo =
    WALLET_LOGOS[connector.id] ??
    connector.icon ??
    `${STATIC_IMAGES_URL}/wallets/wallet.svg`;
  const nameKey = WALLET_NAME_KEYS[connector.id] ?? null;

  return { logo, nameKey };
};

export default getConnectorWalletDetails;
