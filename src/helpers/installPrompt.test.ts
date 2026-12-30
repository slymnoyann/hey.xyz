import { describe, expect, it } from "vitest";
import { resolveInstallMethod } from "./installPrompt";

const IOS =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko)";
const ANDROID = "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36";

describe("resolveInstallMethod", () => {
  it("uses the browser's own dialog when it is offered", () => {
    expect(resolveInstallMethod(`${ANDROID} Chrome/140`, true)).toBe("native");
  });

  it("explains the share menu on iPhone", () => {
    expect(
      resolveInstallMethod(`${IOS} Version/18.0 Mobile Safari/604.1`, false)
    ).toBe("share");
  });

  it("explains the browser menu on Firefox for Android", () => {
    expect(
      resolveInstallMethod("Mozilla/5.0 (Android 15) Firefox/140.0", false)
    ).toBe("menu");
  });

  it("stays quiet where installing is not possible", () => {
    expect(resolveInstallMethod(`${IOS} Mobile/15E148`, false)).toBeNull();
    expect(
      resolveInstallMethod(`${IOS} Instagram 300 Safari/604.1`, false)
    ).toBeNull();
    expect(resolveInstallMethod(`${ANDROID} Chrome/140`, false)).toBeNull();
    expect(resolveInstallMethod(`${ANDROID}; wv) Chrome/140`, true)).toBeNull();
  });
});
