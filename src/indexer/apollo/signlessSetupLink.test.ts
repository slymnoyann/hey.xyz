import { ApolloLink, execute, gql, Observable } from "@apollo/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  setSignlessReadiness,
  settleSignlessSetup
} from "@/helpers/signless/signlessSetupPrompt";
import { needsWalletSignature, signlessSetupLink } from "./signlessSetupLink";

const ACCOUNT = "0x00000000000000000000000000000000000000a1";

const SIGN_REQUEST = {
  post: { __typename: "SponsoredTransactionRequest", raw: {} }
};
const EXECUTED = { post: { __typename: "PostResponse", hash: "0xabc" } };

const CREATE_POST = gql`
  mutation CreatePost {
    post {
      __typename
    }
  }
`;

/** A server that answers each call with the next canned result. */
const serverLink = (answers: object[]) => {
  let calls = 0;
  const link = new ApolloLink(
    () =>
      new Observable((observer) => {
        observer.next({ data: answers[Math.min(calls, answers.length - 1)] });
        calls += 1;
        observer.complete();
      })
  );

  return { calls: () => calls, link };
};

const run = (link: ApolloLink, query = CREATE_POST) =>
  new Promise<unknown[]>((resolve, reject) => {
    const results: unknown[] = [];
    execute(link, { query }).subscribe({
      complete: () => resolve(results),
      error: reject,
      next: (result) => results.push(result.data)
    });
  });

// The fake server answers synchronously, so the dialog is already asked for
// when `run` returns; this only lets queued callbacks run.
const waitForRequest = () => Promise.resolve();

const notReady = () =>
  setSignlessReadiness({
    accountAddress: ACCOUNT,
    canEnable: true,
    isReady: false,
    isRepair: false
  });

describe("needsWalletSignature", () => {
  it("spots a transaction for the wallet to sign", () => {
    expect(needsWalletSignature(SIGN_REQUEST)).toBe(true);
    expect(
      needsWalletSignature({
        follow: { __typename: "SelfFundedTransactionRequest" }
      })
    ).toBe(true);
    expect(needsWalletSignature(EXECUTED)).toBe(false);
    expect(needsWalletSignature(null)).toBe(false);
  });
});

describe("signlessSetupLink", () => {
  beforeEach(() => {
    notReady();
  });

  afterEach(() => {
    settleSignlessSetup("dismissed");
    setSignlessReadiness({ canEnable: false, isReady: null, isRepair: false });
  });

  it("asks for setup and sends the action again once it is enabled", async () => {
    const server = serverLink([SIGN_REQUEST, EXECUTED]);
    const pending = run(ApolloLink.from([signlessSetupLink, server.link]));

    await waitForRequest();
    settleSignlessSetup("enabled");

    expect(await pending).toEqual([EXECUTED]);
    expect(server.calls()).toBe(2);
  });

  it("lets the wallet sign when the reader says not now", async () => {
    const server = serverLink([SIGN_REQUEST, EXECUTED]);
    const pending = run(ApolloLink.from([signlessSetupLink, server.link]));

    await waitForRequest();
    settleSignlessSetup("dismissed");

    expect(await pending).toEqual([SIGN_REQUEST]);
    expect(server.calls()).toBe(1);
  });

  it("asks nothing once silent posting is ready", async () => {
    setSignlessReadiness({
      accountAddress: ACCOUNT,
      canEnable: true,
      isReady: true,
      isRepair: false
    });
    const server = serverLink([SIGN_REQUEST]);

    expect(
      await run(ApolloLink.from([signlessSetupLink, server.link]))
    ).toEqual([SIGN_REQUEST]);
  });

  it("asks nothing of a manager, who cannot enable it", async () => {
    setSignlessReadiness({
      accountAddress: ACCOUNT,
      canEnable: false,
      isReady: false,
      isRepair: false
    });
    const server = serverLink([SIGN_REQUEST]);

    expect(
      await run(ApolloLink.from([signlessSetupLink, server.link]))
    ).toEqual([SIGN_REQUEST]);
  });

  it("leaves owner-wallet mutations alone", async () => {
    const server = serverLink([
      { withdraw: { __typename: "SponsoredTransactionRequest" } }
    ]);
    const withdraw = gql`
      mutation Withdraw {
        withdraw {
          __typename
        }
      }
    `;

    expect(
      await run(ApolloLink.from([signlessSetupLink, server.link]), withdraw)
    ).toEqual([{ withdraw: { __typename: "SponsoredTransactionRequest" } }]);
  });
});
