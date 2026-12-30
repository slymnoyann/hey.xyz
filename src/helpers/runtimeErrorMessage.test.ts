import { describe, expect, it } from "vitest";
import {
  isInternalRuntimeError,
  isNetworkFailureMessage
} from "./runtimeErrorMessage";

describe("isInternalRuntimeError", () => {
  it("matches the minified engine errors a poster cannot act on", () => {
    expect(isInternalRuntimeError("i is not a function")).toBe(true);
    expect(isInternalRuntimeError("t is not a function")).toBe(true);
    expect(
      isInternalRuntimeError(
        "Cannot read properties of undefined (reading 'x')"
      )
    ).toBe(true);
    expect(
      isInternalRuntimeError(
        "Cannot access 'ModalComposer' before initialization"
      )
    ).toBe(true);
    expect(isInternalRuntimeError("Minified React error #130")).toBe(true);
    expect(isInternalRuntimeError("undefined is not an object")).toBe(true);
  });

  it("matches a chunk that never loaded", () => {
    expect(
      isInternalRuntimeError(
        "Failed to fetch dynamically imported module: https://hey.xyz/assets/Post.js"
      )
    ).toBe(true);
    expect(isInternalRuntimeError("Loading chunk 42 failed")).toBe(true);
  });

  it("keeps actionable copy out of the internal bucket", () => {
    expect(
      isInternalRuntimeError(
        "Insufficient GHO in your Lens account. Top up to continue."
      )
    ).toBe(false);
    expect(isInternalRuntimeError("Please sign in your wallet.")).toBe(false);
    expect(isInternalRuntimeError("Some brand new RPC failure")).toBe(false);
  });
});

describe("isNetworkFailureMessage", () => {
  it("matches transport failures", () => {
    expect(isNetworkFailureMessage("Failed to fetch")).toBe(true);
    expect(isNetworkFailureMessage("Load failed")).toBe(true);
    expect(
      isNetworkFailureMessage(
        "Response not successful: Received status code 502"
      )
    ).toBe(true);
    expect(isNetworkFailureMessage("Received status code 429")).toBe(true);
  });

  it("leaves mapped sentinels to translateErrorMessage", () => {
    expect(isNetworkFailureMessage("Wallet not connected")).toBe(false);
    expect(isNetworkFailureMessage("Post not indexed yet")).toBe(false);
  });
});
