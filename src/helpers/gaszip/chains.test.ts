import { readFileSync } from "node:fs";
import { getAddress } from "viem";
import { describe, expect, it } from "vitest";
import {
  GASZIP_DEPOSIT_CHAIN_IDS,
  GASZIP_DIRECT_FORWARDER,
  GASZIP_OUTBOUND_CHAIN_IDS,
  GASZIP_OUTBOUND_MAINNET_CHAIN_IDS,
  GASZIP_UNSUPPORTED_CATALOG_CHAIN_IDS,
  getGasZipForwarder,
  isGasZipDepositChain,
  isGasZipOutboundChain
} from "@/helpers/gaszip/chains";
import { BRIDGE_NETWORKS } from "@/helpers/lifi/bridgePage";

const LENS_CHAIN_ID = 232;

const CATALOG_CHAIN_IDS = new Set(
  BRIDGE_NETWORKS.map((network) => network.chainId)
);

const PROXY_SOURCE = readFileSync(
  new URL("../../../supabase/functions/gaszip/index.ts", import.meta.url),
  "utf8"
);

const readProxyAllowlist = (name: string): number[] => {
  const match = PROXY_SOURCE.match(
    new RegExp(`const ${name} = new Set<number>\\(\\[([\\s\\S]*?)\\]\\);`)
  );

  if (!match) {
    return [];
  }

  return [...match[1].matchAll(/\d+/g)].map((entry) => Number(entry[0]));
};

const sorted = (values: Iterable<number>): number[] =>
  [...values].sort((left, right) => left - right);

describe("Gas.zip inbound forwarder map", () => {
  it("only maps chains that exist in the bridge catalog", () => {
    for (const chainId of Object.keys(GASZIP_DIRECT_FORWARDER)) {
      expect(CATALOG_CHAIN_IDS.has(Number(chainId))).toBe(true);
    }
  });

  it("keeps every forwarder address checksummed", () => {
    for (const address of Object.values(GASZIP_DIRECT_FORWARDER)) {
      expect(getAddress(address)).toBe(address);
      expect(address).toMatch(/^0x[a-fA-F0-9]{40}$/);
    }
  });

  it("excludes catalog chains without an inbound forwarder", () => {
    for (const chainId of GASZIP_UNSUPPORTED_CATALOG_CHAIN_IDS) {
      expect(CATALOG_CHAIN_IDS.has(chainId)).toBe(true);
      expect(isGasZipDepositChain(chainId)).toBe(false);
      expect(getGasZipForwarder(chainId)).toBeNull();
    }
  });

  it("publishes the deposit chain list from the same map", () => {
    expect(sorted(GASZIP_DEPOSIT_CHAIN_IDS)).toEqual(
      sorted(Object.keys(GASZIP_DIRECT_FORWARDER).map(Number))
    );
  });

  it("matches the proxy deposit allowlist", () => {
    expect(sorted(readProxyAllowlist("SUPPORTED_DEPOSIT_CHAIN_IDS"))).toEqual(
      sorted(GASZIP_DEPOSIT_CHAIN_IDS)
    );
  });

  it("returns the pinned forwarder for a supported chain", () => {
    expect(getGasZipForwarder(8453)).toBe(
      "0x391E7C679d29bD940d63be94AD22A25d25b5A604"
    );
    expect(getGasZipForwarder(16661)).toBe(
      "0xaAaAaAaaAaAaAaaAaAAAAAAAAaaaAaAaAaaAaaAa"
    );
    expect(getGasZipForwarder(999_999_999)).toBeNull();
  });
});

describe("Gas.zip outbound chains", () => {
  it("includes Lens in the outbound mainnet list", () => {
    expect(GASZIP_OUTBOUND_MAINNET_CHAIN_IDS.has(LENS_CHAIN_ID)).toBe(true);
    expect(isGasZipOutboundChain(LENS_CHAIN_ID)).toBe(true);
    expect(GASZIP_OUTBOUND_CHAIN_IDS).toContain(LENS_CHAIN_ID);
  });

  it("includes Lens in the inbound forwarder map", () => {
    expect(isGasZipDepositChain(LENS_CHAIN_ID)).toBe(true);
    expect(getGasZipForwarder(LENS_CHAIN_ID)).toBe(
      "0x391E7C679d29bD940d63be94AD22A25d25b5A604"
    );
    expect(GASZIP_DEPOSIT_CHAIN_IDS).toContain(LENS_CHAIN_ID);
  });

  it("only exposes catalog chains as destinations", () => {
    for (const chainId of GASZIP_OUTBOUND_CHAIN_IDS) {
      expect(CATALOG_CHAIN_IDS.has(chainId)).toBe(true);
      expect(GASZIP_OUTBOUND_MAINNET_CHAIN_IDS.has(chainId)).toBe(true);
    }

    expect(GASZIP_OUTBOUND_CHAIN_IDS).not.toContain(3586256);
  });

  it("keeps outbound-only chains available as destinations", () => {
    for (const chainId of [1776, 4663, 4217]) {
      expect(isGasZipOutboundChain(chainId)).toBe(true);
      expect(isGasZipDepositChain(chainId)).toBe(false);
    }
  });

  it("matches the proxy outbound allowlist", () => {
    expect(sorted(readProxyAllowlist("SUPPORTED_OUTBOUND_CHAIN_IDS"))).toEqual(
      sorted(GASZIP_OUTBOUND_CHAIN_IDS)
    );
  });
});
