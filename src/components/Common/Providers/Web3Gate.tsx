import { type ReactNode, useEffect } from "react";
import {
  preloadWeb3Provider,
  useWeb3Ready
} from "@/components/Common/Providers/DeferredWeb3Provider";

interface Web3GateProps {
  children: ReactNode;
  /** Shown while the full wagmi config is still mounting. */
  fallback?: ReactNode;
}

/**
 * Mounts the full wagmi config before rendering children that call wagmi hooks.
 * Prevents WagmiProviderNotFoundError while DeferredWeb3Provider is still
 * loading that chunk.
 */
const Web3Gate = ({ children, fallback = null }: Web3GateProps) => {
  const isWeb3Ready = useWeb3Ready();

  useEffect(() => {
    void preloadWeb3Provider();
  }, []);

  if (!isWeb3Ready) {
    return fallback;
  }

  return children;
};

export default Web3Gate;
