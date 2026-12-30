import { createConfig } from "wagmi";
import { injected, walletConnect } from "wagmi/connectors";
import {
  ACROSS_WAGMI_CHAINS,
  buildAcrossWagmiTransports
} from "@/data/acrossChains";
import {
  SITE_URL,
  STATIC_IMAGES_URL,
  WALLETCONNECT_PROJECT_ID
} from "@/data/constants";
import {
  resolveWalletRedirect,
  setUpMobileWalletConnect
} from "@/helpers/mobileWalletConnect";
import { isMobileWalletDevice } from "@/helpers/walletConnectionDevice";

/**
 * The app's only wagmi config: WalletConnect + injected. Loaded on demand
 * (`preloadWeb3Provider`) so the WalletConnect chunk stays off the cold path.
 */
export const wagmiConfig = createConfig({
  chains: ACROSS_WAGMI_CHAINS,
  connectors: [
    walletConnect({
      metadata: {
        description:
          "Hey.xyz is a decentralized and permissionless social media app built with Lens",
        icons: [`${STATIC_IMAGES_URL}/og/cover.png`],
        name: "Hey",
        redirect:
          typeof navigator === "undefined"
            ? undefined
            : resolveWalletRedirect(navigator.userAgent),
        url: SITE_URL
      },
      projectId: WALLETCONNECT_PROJECT_ID,
      telemetryEnabled: false
    }),
    injected()
  ],
  transports: buildAcrossWagmiTransports()
});

if (isMobileWalletDevice()) {
  const connector = wagmiConfig.connectors.find(
    ({ id }) => id === "walletConnect"
  );

  void connector
    ?.getProvider()
    .then((provider) => {
      setUpMobileWalletConnect(
        provider as Parameters<typeof setUpMobileWalletConnect>[0],
        { isConnecting: () => wagmiConfig.state.status === "connecting" }
      );
    })
    .catch(() => {});
}
