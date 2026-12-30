import { describe, expect, it } from "vitest";
import {
  addressContact,
  addressProblem,
  type BridgeContact,
  contactAddress,
  contactKey,
  isAddress
} from "@/helpers/bridge/contact";

const ACCOUNT = `0x${"aa".repeat(20)}`;
const WALLET = `0x${"BB".repeat(20)}`;
const ada: BridgeContact = {
  account: ACCOUNT,
  person: { avatar: null, name: "@ada" },
  wallet: WALLET
};

describe("contactAddress", () => {
  it("sends to a Hey account on Lens and nowhere else", () => {
    expect(contactAddress(ada, 232)).toBe(ACCOUNT);
    expect(contactAddress(ada, 8453)).toBeNull();
    // Coins for the fee go to several networks at once.
    expect(contactAddress(ada, null)).toBeNull();
  });

  it("takes a typed address as it is, everywhere", () => {
    const typed = addressContact(` ${WALLET} `);

    expect(contactAddress(typed, 232)).toBe(WALLET);
    expect(contactAddress(typed, 1)).toBe(WALLET);
    expect(contactKey(typed)).toBe(WALLET.toLowerCase());
  });
});

describe("addressProblem", () => {
  it("stops what would be gone for good", () => {
    const usdc = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";

    expect(addressProblem(usdc.toLowerCase(), [undefined, usdc])).toBe("token");
    expect(addressProblem(`0x${"0".repeat(40)}`, [])).toBe("burn");
    expect(addressProblem(`0x${"0".repeat(39)}1`, [])).toBe("burn");
    expect(
      addressProblem("0x000000000000000000000000000000000000dEaD", [])
    ).toBe("burn");
    expect(addressProblem(WALLET, [usdc])).toBeNull();
  });
});

describe("isAddress", () => {
  it("wants all of it", () => {
    expect(isAddress(` ${WALLET}`)).toBe(true);
    expect(isAddress(WALLET.slice(0, 41))).toBe(false);
    expect(isAddress("ada")).toBe(false);
  });
});
