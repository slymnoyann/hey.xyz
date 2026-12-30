import { describe, expect, it } from "vitest";
import {
  isNonSquareLogo,
  isValidLogoDimensions,
  prefersDarkLogoPlate
} from "@/helpers/bridge/assetLogo";

describe("prefersDarkLogoPlate", () => {
  it("flags Financial Modeling Prep stock icons for a dark contrast plate", () => {
    expect(
      prefersDarkLogoPlate(
        "https://financialmodelingprep.com/image-stock/RBLX.png"
      )
    ).toBe(true);
    expect(
      prefersDarkLogoPlate(
        "https://www.financialmodelingprep.com/image-stock/HTZ.png"
      )
    ).toBe(true);
  });

  it("keeps standard crypto and Coinbase logos on the default light plate", () => {
    expect(
      prefersDarkLogoPlate(
        "https://metadata.coinbase.com/equity_icons/7c2c9745.png"
      )
    ).toBe(false);
    expect(
      prefersDarkLogoPlate(
        "https://storage.googleapis.com/jumper-strapi-media-prod/uploads/aapl.svg"
      )
    ).toBe(false);
    expect(prefersDarkLogoPlate(null)).toBe(false);
  });
});

describe("isValidLogoDimensions", () => {
  it("rejects zero and tiny placeholder pixels", () => {
    expect(isValidLogoDimensions(0, 0)).toBe(false);
    expect(isValidLogoDimensions(1, 1)).toBe(false);
    expect(isValidLogoDimensions(4, 24)).toBe(false);
  });

  it("accepts real icon dimensions", () => {
    expect(isValidLogoDimensions(24, 24)).toBe(true);
    expect(isValidLogoDimensions(128, 64)).toBe(true);
  });
});

describe("isNonSquareLogo", () => {
  it("treats square and near-square icons as full-bleed cover candidates", () => {
    expect(isNonSquareLogo(64, 64)).toBe(false);
    expect(isNonSquareLogo(100, 95)).toBe(false);
  });

  it("flags wide or tall wordmarks so they switch to object-contain", () => {
    expect(isNonSquareLogo(200, 60)).toBe(true);
    expect(isNonSquareLogo(60, 120)).toBe(true);
  });
});
