import { lazy, Suspense } from "react";
import { type Config, WagmiProvider } from "wagmi";
import { isMobileWalletDevice } from "@/helpers/walletConnectionDevice";

const WalletRequestSheet = lazy(
  () => import("@/components/Shared/Auth/WalletRequestSheet")
);

interface WagmiShellProps {
  config: Config;
}

/**
 * Runs wagmi's hydrate/reconnect for the full config (injected +
 * WalletConnect). It renders no app children (only
 * the phone sheet that waits for a wallet app): `DeferredWeb3Provider` mounts it as
 * a sibling in front of the app and supplies `WagmiContext` itself, so loading
 * web3 never changes where the app sits in the React tree. Wrapping the app in
 * `WagmiProvider` here remounted every page on load (all component state lost,
 * every `cache-and-network` query and mount-time fetch sent a second time).
 */
const WagmiShell = ({ config }: WagmiShellProps) => (
  <WagmiProvider config={config} reconnectOnMount>
    {isMobileWalletDevice() ? (
      <Suspense fallback={null}>
        <WalletRequestSheet />
      </Suspense>
    ) : null}
  </WagmiProvider>
);

export default WagmiShell;
