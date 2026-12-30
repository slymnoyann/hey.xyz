import { concatHex, type Hex, stringToHex, toHex } from "viem";
import { base } from "viem/chains";
import { describe, expect, it } from "vitest";
import {
  BASE_BUILDER_CODE,
  BASE_BUILDER_CODE_CHAIN_ID,
  BASE_BUILDER_CODE_DATA_SUFFIX,
  withBaseBuilderCode
} from "@/helpers/baseBuilderCode";

/**
 * ERC-8021's own end marker, sixteen bytes of `0x8021`. Every attributed
 * transaction ends with it, which is how an indexer finds the suffix at all.
 */
const ERC_8021_MARKER = "0x80218021802180218021802180218021";

/**
 * Schema 0 of ERC-8021, rebuilt here from the specification rather than imported
 * from the library that produced the constant: `codes ∥ codesLength ∥ schemaId
 * ∥ marker`, with the codes ASCII-encoded and comma-separated and the length as
 * a single byte.
 *
 * Writing it out is the point. The constant under test is a frozen string, and a
 * test that only compared it to another frozen string would pass just as happily
 * if both were wrong.
 */
const encodeAttributionSchema0 = (codes: readonly string[]): Hex => {
  const codesHex = stringToHex(codes.join(","));

  return concatHex([
    codesHex,
    toHex((codesHex.length - 2) / 2, { size: 1 }),
    toHex(0, { size: 1 }),
    ERC_8021_MARKER
  ]);
};

describe("BASE_BUILDER_CODE_DATA_SUFFIX", () => {
  /**
   * A worked example published in the `ox` documentation, for a different set of
   * codes. It is here to catch a misreading of the layout itself: if the field
   * order or the length encoding were wrong, the rebuild below would still be
   * self-consistent and would only fail against an external vector like this one.
   */
  it("matches the layout the library documents for a known code set", () => {
    expect(encodeAttributionSchema0(["baseapp", "morpho"])).toBe(
      "0x626173656170702c6d6f7270686f0e0080218021802180218021802180218021"
    );
  });

  it("is the suffix for Hey's own Builder Code", () => {
    expect(encodeAttributionSchema0([BASE_BUILDER_CODE])).toBe(
      BASE_BUILDER_CODE_DATA_SUFFIX
    );
  });

  it("carries the code in ASCII and ends with the ERC-8021 marker", () => {
    expect(BASE_BUILDER_CODE_DATA_SUFFIX.slice(2, 24)).toBe(
      stringToHex(BASE_BUILDER_CODE).slice(2)
    );
    expect(BASE_BUILDER_CODE_DATA_SUFFIX.slice(-32)).toBe(
      ERC_8021_MARKER.slice(2)
    );
  });

  /**
   * `codes ∥ codesLength ∥ schemaId ∥ marker` is 11 + 1 + 1 + 16 bytes for this
   * code. The length is what an indexer uses to walk back to the codes, so a
   * suffix one byte short reads as a truncated code and attributes nothing.
   */
  it("is twenty-nine bytes, with an eleven-byte code", () => {
    expect((BASE_BUILDER_CODE_DATA_SUFFIX.length - 2) / 2).toBe(29);
    expect(BASE_BUILDER_CODE.length).toBe(11);
  });

  it("declares the chain the attribution applies to", () => {
    expect(BASE_BUILDER_CODE_CHAIN_ID).toBe(8453);
    expect(BASE_BUILDER_CODE_CHAIN_ID).toBe(base.id);
  });
});

describe("withBaseBuilderCode", () => {
  const CALLDATA: Hex =
    "0x095ea7b3000000000000000000000000000000000000000000000000";

  it("appends the suffix to Base calldata", () => {
    const data = withBaseBuilderCode(base.id, CALLDATA);

    expect(data).toBe(concatHex([CALLDATA, BASE_BUILDER_CODE_DATA_SUFFIX]));
    /** The call itself has to survive intact and keep its place at the front. */
    expect(data?.startsWith(CALLDATA)).toBe(true);
    expect(data?.endsWith(BASE_BUILDER_CODE_DATA_SUFFIX.slice(2))).toBe(true);
  });

  it("attributes a Base transaction that carries no calldata", () => {
    expect(withBaseBuilderCode(base.id)).toBe(BASE_BUILDER_CODE_DATA_SUFFIX);
  });

  /**
   * The app writes to Lens out of the same clients, and a Base Builder Code on a
   * Lens transaction would credit Hey for a transaction it did not attribute.
   */
  it("leaves another chain's transaction exactly as it was", () => {
    expect(withBaseBuilderCode(232, CALLDATA)).toBe(CALLDATA);
    expect(withBaseBuilderCode(232)).toBeUndefined();
    expect(withBaseBuilderCode(1, CALLDATA)).toBe(CALLDATA);
  });
});
