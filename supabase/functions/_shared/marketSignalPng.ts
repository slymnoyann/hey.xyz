/**
 * Rasterizes 1200x675 Barchart-style market signal SVGs into crisp PNGs inside
 * Supabase Edge Functions (Deno) using `@resvg/resvg-wasm` and Hey's hosted
 * Inter TTF fonts (cached in memory across warm invocations).
 */
import { initWasm, Resvg } from "npm:@resvg/resvg-wasm@2.6.2";

const RESVG_WASM_URL =
  "https://unpkg.com/@resvg/resvg-wasm@2.6.2/index_bg.wasm";
const FONT_URLS = [
  "https://hey.xyz/fonts/og/Inter-Regular.ttf",
  "https://hey.xyz/fonts/og/Inter-SemiBold.ttf"
] as const;

let wasmReadyPromise: Promise<void> | null = null;
let fontBuffersPromise: Promise<Uint8Array[]> | null = null;

const ensureWasm = (): Promise<void> => {
  if (!wasmReadyPromise) {
    wasmReadyPromise = (async () => {
      const response = await fetch(RESVG_WASM_URL, {
        signal: AbortSignal.timeout(10_000)
      });
      if (!response.ok) {
        throw new Error(`Failed to fetch resvg wasm: HTTP ${response.status}`);
      }
      await initWasm(await response.arrayBuffer());
    })().catch((error) => {
      wasmReadyPromise = null;
      throw error;
    });
  }

  return wasmReadyPromise;
};

const loadFonts = (): Promise<Uint8Array[]> => {
  if (!fontBuffersPromise) {
    fontBuffersPromise = Promise.all(
      FONT_URLS.map(async (url) => {
        const response = await fetch(url, {
          signal: AbortSignal.timeout(10_000)
        });
        if (!response.ok) {
          throw new Error(
            `Failed to load font ${url}: HTTP ${response.status}`
          );
        }
        return new Uint8Array(await response.arrayBuffer());
      })
    ).catch((error) => {
      fontBuffersPromise = null;
      throw error;
    });
  }

  return fontBuffersPromise;
};

/**
 * Converts an SVG string into a PNG byte buffer. Returns `null` on failure so
 * callers can gracefully fall back to a text-only post instead of aborting.
 */
export const renderSvgToPng = async (
  svg: string
): Promise<Uint8Array | null> => {
  try {
    const [, fontBuffers] = await Promise.all([ensureWasm(), loadFonts()]);
    const resvg = new Resvg(svg, {
      fitTo: { mode: "width", value: 1200 },
      font: {
        defaultFontFamily: "Inter",
        fontBuffers,
        loadSystemFonts: false
      }
    });
    const rendered = resvg.render();
    return rendered.asPng();
  } catch (error) {
    console.error("SVG-to-PNG chart render failed:", error);
    return null;
  }
};
