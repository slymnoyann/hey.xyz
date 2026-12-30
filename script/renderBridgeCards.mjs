/**
 * Draws the pictures that links to /bridge and its network pages are shared
 * with, into public/og/cards. They come from the same code as the picture of a
 * finished transfer (`src/helpers/moneyShareCard.ts`), so both look alike.
 *
 * Re-run it when that drawing changes or a network is added:
 *
 *   node script/renderBridgeCards.mjs http://localhost:4783 [slug …]
 *
 * It needs the dev server, whose page draws, and PHP with GD, which brings each
 * picture down to a palette: 64 of them ship with the site.
 */

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "@playwright/test";

const [base = "http://localhost:4783", ...only] = process.argv.slice(2);
const root = join(import.meta.dirname, "..");
const cards = join(root, "public/og/cards");
const { networks } = JSON.parse(
  readFileSync(join(root, "src/data/bridgeNetworks.json"), "utf8")
);
const pages = [
  { slug: null },
  ...networks.map(({ chainId, name, nativeSymbol, slug }) => ({
    chainId,
    name,
    slug,
    symbol: nativeSymbol
  }))
].filter(({ slug }) => only.length === 0 || only.includes(slug ?? "index"));

const TO_PALETTE = `
$image = imagecreatefromstring(stream_get_contents(STDIN));
imagetruecolortopalette($image, true, 160);
imagepng($image, null, 9);
`;

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`${base}/bridge`, { waitUntil: "domcontentloaded" });
// The form on screen means the styles are there, and with them the typeface.
await page.locator("input[inputmode=decimal]").waitFor({ timeout: 60_000 });

const drawn = await page.evaluate(async (wanted) => {
  const from = (path) => import(/* @vite-ignore */ path);
  const [api, supplemental, assets, colors, card, bridgePage] =
    await Promise.all([
      from("/src/helpers/lifi/api.ts"),
      from("/src/helpers/bridge/supplementalChains.ts"),
      from("/src/helpers/bridge/assets.ts"),
      from("/src/data/bridgeNetworkColors.ts"),
      from("/src/helpers/moneyShareCard.ts"),
      from("/src/helpers/lifi/bridgePage.ts")
    ]);
  const chains = supplemental.mergeBridgeChains(await api.fetchLifiChains());
  const end = ({ chain, token }) => {
    const listed = chains.find(({ id }) => id === chain.id) ?? chain;
    const coin =
      listed.nativeToken?.address === token.address
        ? listed.nativeToken
        : token;

    return {
      amount: coin.symbol,
      badge: { logo: assets.bridgeChainLogo(listed), name: chain.name },
      caption: chain.name,
      color:
        colors.BRIDGE_NETWORK_COLORS[chain.id] ?? colors.NEUTRAL_NETWORK_COLOR,
      // A coin without a logo of its own goes by its network's.
      logo: assets.bridgeTokenLogo(coin) ?? assets.bridgeChainLogo(listed),
      name: coin.symbol
    };
  };
  const pictures = [];

  for (const { slug } of wanted) {
    const pair = assets.openingPair(slug);
    const blob = await card.renderMoneyShareCard({
      from: end(pair.from),
      headline:
        slug === null
          ? `${Math.floor(bridgePage.BRIDGE_NETWORKS.length / 10) * 10}+ networks`
          : pair.from.chain.id === pair.to.chain.id
            ? "Swap"
            : "Bridge",
      height: 630,
      link: `hey.xyz/bridge${slug === null ? "" : `/${slug}`}`,
      note: "Hey takes no fee",
      to: end(pair.to)
    });
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let binary = "";

    for (let index = 0; index < bytes.length; index += 32_768) {
      binary += String.fromCharCode(...bytes.subarray(index, index + 32_768));
    }

    pictures.push({ png: btoa(binary), slug });
  }

  return pictures;
}, pages);

await browser.close();

let total = 0;

for (const { png, slug } of drawn) {
  const file = slug === null ? "bridge.png" : `bridge-${slug}.png`;
  const small = execFileSync("php", ["-r", TO_PALETTE], {
    input: Buffer.from(png, "base64"),
    maxBuffer: 16 * 1024 * 1024
  });

  writeFileSync(join(cards, file), small);
  total += small.length;
}

console.log(`${drawn.length} pictures, ${Math.round(total / 1024)} KB`);
