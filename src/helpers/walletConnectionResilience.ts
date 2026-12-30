import type { Address } from "viem";
import type { Config, Connector } from "wagmi";
import {
  connect,
  getAccount,
  getConnectors,
  getWalletClient,
  reconnect
} from "wagmi/actions";
import { WALLET_ERRORS } from "@/data/errors";
import isSameAddress from "@/helpers/isSameAddress";
import { canUseSignlessInsteadOfOwnerWallet } from "@/helpers/signless/canUseSignlessInsteadOfOwnerWallet";
import { isMobileWalletDevice, sleep } from "@/helpers/walletConnectionDevice";

export { isMobileWalletDevice, sleep } from "@/helpers/walletConnectionDevice";

const RECONNECT_SETTLE_ATTEMPTS = 20;
const RECONNECT_SETTLE_DELAY_MS = 150;
const DESKTOP_PRIME_BACKOFF_MS = [0, 320, 520];
const MOBILE_PRIME_BACKOFF_MS = [0, 600, 1200, 1800];
const DESKTOP_WALLET_CLIENT_RETRY_MS = 380;
const MOBILE_WALLET_CLIENT_RETRY_MS = 1200;

const getPrimeBackoffMs = (): number[] =>
  isMobileWalletDevice() ? MOBILE_PRIME_BACKOFF_MS : DESKTOP_PRIME_BACKOFF_MS;

const getWalletClientRetrySleepMs = (): number =>
  isMobileWalletDevice()
    ? MOBILE_WALLET_CLIENT_RETRY_MS
    : DESKTOP_WALLET_CLIENT_RETRY_MS;

/** Hold until an in-flight hydrate reconnect finishes. */
const waitForWalletStatusToSettle = async (config: Config): Promise<void> => {
  for (let attempt = 0; attempt < RECONNECT_SETTLE_ATTEMPTS; attempt++) {
    const { status } = getAccount(config);

    if (status !== "connecting" && status !== "reconnecting") {
      return;
    }

    await sleep(RECONNECT_SETTLE_DELAY_MS);
  }
};

export const primeWalletConnection = async (config: Config): Promise<void> => {
  const backoffMs = getPrimeBackoffMs();

  for (let i = 0; i < backoffMs.length; i++) {
    const { isConnected } = getAccount(config);
    if (isConnected) {
      return;
    }

    if (backoffMs[i] > 0) {
      await sleep(backoffMs[i]);
    }

    await reconnect(config).catch(() => {});
  }

  const { isConnected } = getAccount(config);
  if (!isConnected) {
    throw new Error(WALLET_ERRORS.NO_ACTIVE_CONNECTION);
  }
};

const resolveInjectedConnector = (config: Config): Connector | undefined => {
  const connectors = getConnectors(config);

  return (
    connectors.find((connector) => connector.id === "injected") ??
    connectors.find((connector) => connector.type === "injected")
  );
};

const readAuthorizedInjectedAddresses = async (
  connector: Connector
): Promise<string[]> => {
  try {
    const provider = (await connector.getProvider()) as {
      request?: (args: { method: string }) => Promise<unknown>;
    };
    const accounts = await provider.request?.({ method: "eth_accounts" });

    if (!Array.isArray(accounts)) {
      return [];
    }

    return accounts.filter(
      (account): account is string => typeof account === "string"
    );
  } catch {
    return [];
  }
};

/** Reconnect, then silently connect injected if it already authorized the owner. */
export const ensureOwnerWalletConnected = async (
  config: Config,
  ownerAddress?: Address | null
): Promise<void> => {
  await waitForWalletStatusToSettle(config);
  await primeWalletConnection(config).catch(() => {});

  const account = getAccount(config);

  if (ownerAddress && isSameAddress(account.address, ownerAddress)) {
    return;
  }

  if (account.isConnected) {
    return;
  }

  const injectedConnector = resolveInjectedConnector(config);

  if (!injectedConnector) {
    return;
  }

  const authorizedAddresses =
    await readAuthorizedInjectedAddresses(injectedConnector);

  if (authorizedAddresses.length === 0) {
    return;
  }

  if (
    ownerAddress &&
    !authorizedAddresses.some((address) => isSameAddress(address, ownerAddress))
  ) {
    return;
  }

  await connect(config, { connector: injectedConnector }).catch(() => {});
};

type WalletClientParams = NonNullable<Parameters<typeof getWalletClient>[1]>;

export const primeWalletConnectionIfNeeded = async (
  config: Config,
  lensAccountAddress?: Address | null
): Promise<void> => {
  if (await canUseSignlessInsteadOfOwnerWallet(lensAccountAddress)) {
    return;
  }

  await primeWalletConnection(config);
};

export const getWalletClientWithRetry = async (
  config: Config,
  params: WalletClientParams
) => {
  let client = await getWalletClient(config, params).catch(() => null);
  if (client) {
    return client;
  }

  await reconnect(config).catch(() => {});
  await sleep(getWalletClientRetrySleepMs());
  client = await getWalletClient(config, params).catch(() => null);
  return client;
};
