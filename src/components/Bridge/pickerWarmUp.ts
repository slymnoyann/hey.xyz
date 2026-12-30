import type { QueryClient } from "@tanstack/react-query";
import type { Address } from "viem";
import { type BridgeAsset, bridgeTokenLogo } from "@/helpers/bridge/assets";
import {
  everyTokensQuery,
  mainTokensQuery,
  networkTokensQuery,
  type TokenLists,
  walletTokensQuery
} from "@/helpers/bridge/tokenLists";
import {
  heldAssets,
  networksInUse,
  readWalletHoldings,
  useWalletHoldingsStore
} from "@/helpers/bridge/walletHoldings";
import type { LifiChain, LifiToken } from "@/helpers/lifi/types";

/** Read this recently, the holdings are still what the picker opens with. */
const WARM_MS = 30_000;
/** A node may be a few blocks behind the one that saw the transfer. */
const SECOND_LOOK_MS = 4_000;
/** As many rows as a phone shows at a time. */
const FIRST_LOGOS = 8;

/** A logo takes longer to come than the list it stands in. */
const loadLogos = (tokens: readonly LifiToken[]) => {
  for (const token of tokens.slice(0, FIRST_LOGOS)) {
    const logo = bridgeTokenLogo(token);

    if (logo) {
      new Image().src = logo;
    }
  }
};

/**
 * Has what the picker shows ready before anyone opens it: the tokens of the
 * networks and, for whoever has a wallet, what is in it. The busiest networks
 * come first and have answered while the rest are still being asked, and those
 * the wallet is used on are looked at more closely at the end.
 */
export const warmUpPicker = async ({
  account,
  chainId,
  chains,
  lifiChainIds,
  queryClient
}: {
  account: Address | null;
  /** The network a visitor's list opens on. */
  chainId: number;
  chains: readonly LifiChain[];
  lifiChainIds: ReadonlySet<number>;
  queryClient: QueryClient;
}): Promise<void> => {
  const main = queryClient
    .fetchQuery(mainTokensQuery(lifiChainIds))
    .catch((): TokenLists => ({}));

  if (!account) {
    loadLogos((await main)[chainId] ?? []);
    return;
  }

  const count = (lists: TokenLists) =>
    readWalletHoldings(
      account,
      chains
        .filter(({ id }) => lists[id] || !lifiChainIds.has(id))
        .map(({ id, nativeToken }) => ({
          chainId: id,
          tokens: [...(nativeToken ? [nativeToken] : []), ...(lists[id] ?? [])]
        })),
      WARM_MS
    );

  // Takes LI.FI some seconds, so nothing waits for it.
  void queryClient
    .fetchQuery(walletTokensQuery(account))
    .then(count, () => undefined);
  await count(await main);
  await count(await queryClient.fetchQuery(everyTokensQuery).catch(() => ({})));

  const inUse = networksInUse(useWalletHoldingsStore.getState().networks);
  const further = await Promise.all(
    inUse
      .filter((id) => lifiChainIds.has(id))
      .map(async (id) => [
        id,
        await queryClient.fetchQuery(networkTokensQuery(id)).catch(() => [])
      ])
  );

  await count(Object.fromEntries(further));

  loadLogos(
    heldAssets(useWalletHoldingsStore.getState().networks).map(
      ({ token }) => token
    )
  );
};

/** Counts again what a transfer has moved, at both of its ends. */
export const recountAssets = (
  account: Address,
  assets: readonly BridgeAsset[]
) => {
  const questions = assets.map(({ chain, token }) => ({
    chainId: chain.id,
    tokens: token ? [token] : []
  }));

  void readWalletHoldings(account, questions);
  setTimeout(() => void readWalletHoldings(account, questions), SECOND_LOOK_MS);
};
