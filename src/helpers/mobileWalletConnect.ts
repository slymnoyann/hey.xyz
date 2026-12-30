import { UserRejectedRequestError } from "viem";
import useWalletRequestStore from "@/store/non-persisted/wallet/useWalletRequestStore";

/** Written by the WalletConnect modal, read by its SDK before each request. */
const SDK_DEEP_LINK_KEY = "WALLETCONNECT_DEEPLINK_CHOICE";
const DEEP_LINK_KEY = "hey:wallet-app-link";
/** Phones drop a background page's socket within seconds. */
const STALE_AFTER_HIDDEN_MS = 1000;

const SIGNING_METHODS = new Set([
  "eth_sendTransaction",
  "eth_signTypedData",
  "eth_signTypedData_v4",
  "personal_sign",
  "wallet_sendCalls"
]);
/** Often answered without the wallet app, so only a sent request counts. */
const NETWORK_METHODS = new Set([
  "wallet_addEthereumChain",
  "wallet_switchEthereumChain"
]);

interface RequestArguments {
  method: string;
  params?: unknown;
}

interface SentRequest {
  id: number;
  request: { method: string };
  topic: string;
}

interface WalletConnectProvider {
  request: (args: RequestArguments, expiry?: number) => Promise<unknown>;
  session?: {
    peer: {
      metadata: {
        name?: string;
        redirect?: { native?: string; universal?: string };
      };
    };
  };
  signer: {
    client?: {
      core: { relayer: { restartTransport: () => Promise<void> } };
      events: {
        on: (
          event: "session_request_sent",
          listener: (sent: SentRequest) => void
        ) => void;
      };
    };
  };
}

interface WalletAppLink {
  href: string;
  name: string | null;
}

/**
 * Where a wallet app should send the reader once it is done. MetaMask on
 * Android steps back by itself as soon as `redirect` is present. On iOS it
 * opens `native`, so only browsers with their own scheme can be named: Safari
 * and home screen apps have none, and a site URL would open a second copy of
 * the page that knows nothing about the pending login.
 */
export const resolveWalletRedirect = (
  userAgent: string
): { native: string; universal: string } | undefined => {
  if (/Android/i.test(userAgent)) {
    return { native: "", universal: "" };
  }

  if (/CriOS\//.test(userAgent)) {
    return { native: "googlechrome://", universal: "" };
  }

  if (/FxiOS\//.test(userAgent)) {
    return { native: "firefox://", universal: "" };
  }

  return;
};

export const buildWalletRequestUrl = (
  href: string,
  requestId: number,
  topic: string
): string =>
  `${href.replace(/\/$/, "")}/wc?requestId=${requestId}&sessionTopic=${topic}`;

const parseLink = (raw: string | null): WalletAppLink | null => {
  if (!raw) {
    return null;
  }

  try {
    const { href, name } = JSON.parse(raw) as Partial<WalletAppLink>;

    return href ? { href, name: name ?? null } : null;
  } catch {
    return null;
  }
};

/**
 * The SDK opens the wallet app while the request is still being sent. The
 * phone then suspends the page, the request never leaves and the wallet shows
 * nothing to sign. Its link is moved aside here so the app opens it instead,
 * once the request is out.
 */
const claimSdkLink = (): void => {
  try {
    const raw = localStorage.getItem(SDK_DEEP_LINK_KEY);

    if (raw) {
      localStorage.setItem(DEEP_LINK_KEY, raw);
      localStorage.removeItem(SDK_DEEP_LINK_KEY);
    }
  } catch {
    //
  }
};

/** The saved link, unless it belongs to a wallet from an earlier session. */
const readWalletAppLink = (
  provider: WalletConnectProvider
): WalletAppLink | null => {
  const metadata = provider.session?.peer.metadata;
  const redirect = metadata?.redirect;
  const peerHref = redirect?.native || redirect?.universal;

  try {
    const saved = parseLink(localStorage.getItem(DEEP_LINK_KEY));

    if (saved) {
      return saved;
    }
  } catch {
    //
  }

  return peerHref ? { href: peerHref, name: metadata?.name ?? null } : null;
};

export const openWalletApp = (url: string): void => {
  // A web link needs its own tab; `_self` would navigate this page away.
  window.open(
    url,
    /^https?:/.test(url) ? "_blank" : "_self",
    "noreferrer noopener"
  );
};

export const clearWalletAppLink = (): void => {
  try {
    localStorage.removeItem(DEEP_LINK_KEY);
  } catch {
    //
  }
};

let nextRequestId = 0;

/**
 * Makes WalletConnect usable from a phone browser: opens the wallet after the
 * request was sent, shows what is being waited for, and reconnects as soon as
 * the reader comes back so the wallet's answer is picked up at once.
 */
export const setUpMobileWalletConnect = (
  provider: WalletConnectProvider,
  { isConnecting }: { isConnecting: () => boolean }
): void => {
  const { client } = provider.signer;

  if (!client) {
    return;
  }

  const sendRequest = provider.request.bind(provider);
  const { getState, setState } = useWalletRequestStore;

  const clear = (id: number): void => {
    if (getState().request?.id === id) {
      setState({ request: null });
    }
  };

  provider.request = (args, expiry) => {
    const isSigning = SIGNING_METHODS.has(args.method);

    if (!isSigning && !NETWORK_METHODS.has(args.method)) {
      return sendRequest(args, expiry);
    }

    claimSdkLink();

    if (!isSigning) {
      return sendRequest(args, expiry);
    }

    nextRequestId += 1;
    const id = nextRequestId;

    return new Promise((resolve, reject) => {
      setState({
        request: {
          cancel: () => {
            clear(id);
            reject(new UserRejectedRequestError(new Error("User rejected")));
          },
          id,
          openUrl: null,
          walletName: readWalletAppLink(provider)?.name ?? null
        }
      });
      sendRequest(args, expiry)
        .then(resolve, reject)
        .finally(() => clear(id));
    });
  };

  client.events.on("session_request_sent", ({ id, request, topic }) => {
    const isSigning = SIGNING_METHODS.has(request.method);

    if (!isSigning && !NETWORK_METHODS.has(request.method)) {
      return;
    }

    const link = readWalletAppLink(provider);

    if (!link) {
      return;
    }

    const openUrl = buildWalletRequestUrl(link.href, id, topic);
    const pending = getState().request;

    if (isSigning) {
      // Cancelled while it was being sent.
      if (!pending) {
        return;
      }

      setState({ request: { ...pending, openUrl, walletName: link.name } });
    }

    if (document.visibilityState === "visible") {
      openWalletApp(openUrl);
    }
  });

  let hiddenAt = 0;

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      hiddenAt = Date.now();
      return;
    }

    if (!hiddenAt || Date.now() - hiddenAt < STALE_AFTER_HIDDEN_MS) {
      return;
    }

    hiddenAt = 0;

    if (getState().request || provider.session || isConnecting()) {
      void client.core.relayer.restartTransport().catch(() => {});
    }
  });
};
