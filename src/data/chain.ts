import type { Chain } from "viem";
import { defineChain } from "viem";
import { chainConfig } from "viem/zksync";

/**
 * Lens Chain mainnet.
 *
 * Mirrors `chains.mainnet` from `@lens-chain/sdk/viem` v1.0.3 so the app does
 * not ship the SDK. Every field the SDK sets is reproduced here:
 *
 * - `...chainConfig` (block time, zkSync formatters/serializers, custom tx) is
 *   required — Lens is zkSync-based and dropping it breaks signed transactions.
 * - `contracts.multicall3` / `wrappedGasToken` must match the SDK addresses.
 *
 * The SDK also sets `fees: { estimateFeesPerGas: 0n }`. viem only honours that
 * hook when it is a function (`internal_estimateFeesPerGas`, "typeof ... ===
 * 'function'"), so the bigint is inert on our viem version and omitting it
 * keeps the current runtime behaviour exactly. Do not convert it to a function
 * that returns zero fees — that would change gas pricing.
 *
 * If the SDK later changes RPCs, addresses, or fees, update this constant and
 * the version note above. `acrossChains.ts` imports CHAIN instead of duplicating
 * it, so this file is the single source of truth.
 */
export const CHAIN = defineChain({
  ...chainConfig,
  blockExplorers: {
    default: {
      name: "Lens Explorer",
      url: "https://explorer.lens.xyz/"
    }
  },
  contracts: {
    multicall3: {
      address: "0x6b6dEa4D80e3077D076733A04c48F63c3BA49320"
    },
    wrappedGasToken: {
      address: "0x6bdc36e20d267ff0dd6097799f82e78907105e2f"
    }
  },
  id: 232,
  name: "Lens",
  nativeCurrency: {
    decimals: 18,
    name: "GHO Token",
    symbol: "GHO"
  },
  network: "lens-chain-mainnet",
  rpcUrls: {
    default: {
      http: ["https://rpc.lens.xyz"]
    }
  },
  testnet: false
  // Deliberately widened to `Chain`: the SDK exported a widened chain type, and
  // a formatter-specific type is not assignable to the generic `PublicClient`
  // parameters the transaction helpers take. Type-only, no runtime effect.
}) as Chain;
