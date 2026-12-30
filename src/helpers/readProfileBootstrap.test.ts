import { describe, expect, it } from "vitest";
import {
  readProfileBootstrap,
  toProfileBootstrapAccount
} from "./readProfileBootstrap";

describe("readProfileBootstrap", () => {
  it("returns null outside the browser", () => {
    expect(readProfileBootstrap({ username: "hey" })).toBeNull();
  });
});

describe("toProfileBootstrapAccount", () => {
  it("builds a public identity without follow operations", () => {
    const account = toProfileBootstrapAccount({
      address: "0x1111111111111111111111111111111111111111",
      attributes: [{ key: "location", value: "Istanbul" }],
      bio: "hello",
      followers: 0,
      name: "Hey",
      username: "hey"
    });

    expect(account?.metadata?.bio).toBe("hello");
    expect(account?.metadata?.attributes?.[0]?.value).toBe("Istanbul");
    expect(account?.username?.localName).toBe("hey");
    expect(account && "operations" in account).toBe(false);
  });

  it("ignores a username that is not a handle", () => {
    const account = toProfileBootstrapAccount({
      address: "0x1111111111111111111111111111111111111111",
      username: "0x1111111111111111111111111111111111111111"
    });

    expect(account?.username).toBeNull();
  });
});
