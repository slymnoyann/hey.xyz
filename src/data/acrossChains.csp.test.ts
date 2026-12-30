import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ACROSS_WAGMI_CHAINS, getAcrossChainRpcUrl } from "@/data/acrossChains";

const bridgeRpcOrigins = () =>
  [
    ...new Set(
      ACROSS_WAGMI_CHAINS.map((chain) => {
        const rpcUrl = getAcrossChainRpcUrl(chain.id);

        return new URL(rpcUrl).origin;
      })
    )
  ].sort();

describe("bridge RPC connect-src", () => {
  it("allows every balance RPC origin in the document policy", () => {
    const policyFiles = [
      "../../public/.htaccess",
      "../../public/og/bootstrap.php"
    ];
    const origins = bridgeRpcOrigins();

    expect(origins).toContain("https://mainnet.optimism.io");

    for (const relativePath of policyFiles) {
      const source = readFileSync(
        fileURLToPath(new URL(relativePath, import.meta.url)),
        "utf8"
      );
      const connectSrc = source.match(/connect-src ([^;"]+)/)?.[1] ?? "";

      for (const origin of origins) {
        expect(connectSrc, `${relativePath} allows ${origin}`).toContain(
          origin
        );
      }
    }
  });
});
