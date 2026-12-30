import {
  type ComponentType,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useState
} from "react";
import { type Config, WagmiContext } from "wagmi";

interface WagmiShellProps {
  config: Config;
}

/** The full wagmi config plus the shell that mounts it. */
interface WagmiSetup {
  config: Config;
  shell: ComponentType<WagmiShellProps>;
}

const Web3ReadyContext = createContext(false);

export const useWeb3Ready = (): boolean => useContext(Web3ReadyContext);

let web3ImportPromise: Promise<WagmiSetup> | null = null;
let web3LoadRequested = false;
const web3LoadListeners = new Set<() => void>();

const notifyWeb3LoadRequested = (): void => {
  for (const listener of web3LoadListeners) {
    listener();
  }
};

const loadWeb3Provider = (): Promise<WagmiSetup> => {
  web3ImportPromise ??= Promise.all([
    import("./WagmiShell"),
    import("./Web3Provider")
  ])
    .then(([shellModule, web3Module]) => ({
      config: web3Module.wagmiConfig,
      shell: shellModule.default
    }))
    .catch((error) => {
      web3ImportPromise = null;
      console.error("Failed to load Web3Provider", error);
      throw error;
    });

  return web3ImportPromise;
};

/**
 * Resolve the full wagmi config, loading and mounting it on demand. Use this
 * from action handlers that may run before `WagmiProvider` is mounted.
 */
export const getWeb3Config = (): Promise<Config> => {
  web3LoadRequested = true;
  notifyWeb3LoadRequested();
  return loadWeb3Provider().then(({ config }) => config);
};

/** Load the full wagmi config (injected + WalletConnect). */
export const preloadWeb3Provider = (): Promise<void> =>
  getWeb3Config()
    .then(() => {})
    .catch(() => {});

interface DeferredWeb3ProviderProps {
  children: ReactNode;
  eager?: boolean;
}

const DeferredWeb3Provider = ({
  children,
  eager = false
}: DeferredWeb3ProviderProps) => {
  const [setup, setSetup] = useState<WagmiSetup | null>(null);
  const [shouldLoad, setShouldLoad] = useState(
    () => eager || web3LoadRequested
  );

  useEffect(() => {
    if (eager || web3LoadRequested) {
      setShouldLoad(true);
    }
  }, [eager]);

  useEffect(() => {
    const handleRequest = () => {
      setShouldLoad(true);
    };

    web3LoadListeners.add(handleRequest);
    return () => {
      web3LoadListeners.delete(handleRequest);
    };
  }, []);

  useEffect(() => {
    if (!shouldLoad) {
      return;
    }

    let cancelled = false;

    void loadWeb3Provider()
      .then((next) => {
        if (!cancelled) {
          setSetup(next);
        }
      })
      .catch(() => {
        // Leave children without wagmi until a later request retries.
      });

    return () => {
      cancelled = true;
    };
  }, [shouldLoad]);

  const Shell = setup?.shell ?? null;
  const config = setup?.config;

  // The tree shape must not change when web3 arrives: `children` stays the
  // second child of the same `WagmiContext` provider, and only its value
  // flips. Nesting the app inside the loaded shell instead moved it to a new
  // position, which React treats as a different tree and remounts — every
  // page lost its state and re-sent its mount-time requests on each load.
  // The shell renders in front of the app so wagmi hydrates before any
  // consumer reads the new context value in the same render pass.
  return (
    <Web3ReadyContext value={Boolean(Shell && config)}>
      {Shell && config ? <Shell config={config} /> : null}
      <WagmiContext value={config}>{children}</WagmiContext>
    </Web3ReadyContext>
  );
};

export default DeferredWeb3Provider;
