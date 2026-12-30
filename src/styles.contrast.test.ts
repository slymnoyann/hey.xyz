import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

type Rgba = [number, number, number, number];

const css = readFileSync(join(process.cwd(), "src/styles.css"), "utf8");

const blockContaining = (needle: string): string => {
  const index = css.indexOf(needle);

  if (index === -1) {
    throw new Error(`token block not found: ${needle}`);
  }

  const start = css.lastIndexOf("{", index);
  let depth = 0;

  for (let i = start; i < css.length; i++) {
    if (css[i] === "{") {
      depth++;
    } else if (css[i] === "}") {
      depth--;

      if (depth === 0) {
        return css.slice(start + 1, i);
      }
    }
  }

  throw new Error(`unbalanced block around: ${needle}`);
};

const parseTokens = (block: string): Record<string, string> => {
  const tokens: Record<string, string> = {};

  for (const match of block.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) {
    tokens[match[1]] = match[2].trim();
  }

  return tokens;
};

const lightTokens = parseTokens(
  blockContaining("--color-text-primary: #1a1a1f")
);
const darkOverrides = parseTokens(
  blockContaining("--color-text-primary: #f2f2f4")
);
const darkTokens = { ...lightTokens, ...darkOverrides };

const parseColor = (value: string): Rgba => {
  const hex = value.match(/^#([\da-f]{6})$/i);

  if (hex) {
    const raw = hex[1];

    return [
      Number.parseInt(raw.slice(0, 2), 16),
      Number.parseInt(raw.slice(2, 4), 16),
      Number.parseInt(raw.slice(4, 6), 16),
      1
    ];
  }

  const rgb = value.match(
    /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/
  );

  if (rgb) {
    return [
      Number.parseFloat(rgb[1]),
      Number.parseFloat(rgb[2]),
      Number.parseFloat(rgb[3]),
      rgb[4] === undefined ? 1 : Number.parseFloat(rgb[4])
    ];
  }

  throw new Error(`unparsed colour: ${value}`);
};

const over = (fg: Rgba, bg: Rgba): Rgba => [
  fg[0] * fg[3] + bg[0] * (1 - fg[3]),
  fg[1] * fg[3] + bg[1] * (1 - fg[3]),
  fg[2] * fg[3] + bg[2] * (1 - fg[3]),
  1
];

const linear = (channel: number) => {
  const value = channel / 255;

  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

const luminance = ([r, g, b]: Rgba) =>
  0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

const contrast = (a: Rgba, b: Rgba) => {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];

  return (hi + 0.05) / (lo + 0.05);
};

const theme = (tokens: Record<string, string>) => (name: string) => {
  const raw = tokens[name];

  if (raw === undefined) {
    throw new Error(`missing token: ${name}`);
  }

  return parseColor(raw);
};

const assertAa = (
  tokens: Record<string, string>,
  label: string,
  foreground: string,
  background: string
) => {
  const color = theme(tokens);
  const canvas = color("--color-surface-canvas");
  const surface = over(color(background), canvas);
  const ratio = contrast(over(color(foreground), surface), surface);

  expect(
    ratio,
    `${label}: ${foreground} on ${background}`
  ).toBeGreaterThanOrEqual(4.5);
};

const TEXT_TOKENS = [
  "--color-text-primary",
  "--color-text-secondary",
  "--color-text-tertiary"
];

const SURFACES = [
  "--color-surface-canvas",
  "--color-surface-chrome",
  "--color-surface-raised",
  "--color-surface-inset",
  "--color-surface-hover",
  "--color-surface-selected"
];

describe.each([
  ["light", lightTokens],
  ["dark", darkTokens]
] as const)("%s theme text contrast", (_name, tokens) => {
  it("body text tokens clear AA on every surface", () => {
    for (const text of TEXT_TOKENS) {
      for (const surface of SURFACES) {
        assertAa(tokens, "body", text, surface);
      }
    }
  });

  it("state text tokens clear AA on every surface", () => {
    for (const text of [
      "--color-brand-text",
      "--color-danger-text",
      "--color-warning-text",
      "--color-success-text"
    ]) {
      for (const surface of SURFACES) {
        assertAa(tokens, "state", text, surface);
      }
    }
  });

  it("post action accents clear AA where posts are painted", () => {
    for (const action of ["comment", "repost", "like", "bookmark", "share"]) {
      for (const surface of [
        "--color-surface-chrome",
        "--color-surface-raised"
      ]) {
        assertAa(tokens, "action", `--color-action-${action}`, surface);
      }
    }
  });

  it("white label on the filled brand action clears AA", () => {
    const color = theme(tokens);
    const fill = color("--color-brand-600");
    const white = parseColor("#ffffff");

    expect(contrast(white, fill)).toBeGreaterThanOrEqual(4.5);
  });

  it("tertiary text holds AA on the control fill", () => {
    assertAa(
      tokens,
      "control",
      "--color-text-tertiary",
      "--color-fill-control"
    );
  });
});

describe("on-media accents", () => {
  // A reels chip is 70% black over video; a pure-white frame leaves #4d4d4d.
  const worstCasePlate = parseColor("#4d4d4d");

  it.each([
    "--color-brand-on-media",
    "--color-comment-on-media",
    "--color-success-on-media",
    "--color-warning-on-media",
    "--color-danger-on-media"
  ])("%s clears AA on the lightest possible chip", (token) => {
    const color = parseColor(lightTokens[token]);

    expect(contrast(color, worstCasePlate)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("brand-50 selected row", () => {
  it("brand text clears AA on the light selected tint", () => {
    assertAa(lightTokens, "selected", "--color-brand-text", "--color-brand-50");
  });
});
