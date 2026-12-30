import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import lensFetch, { resetLensFetchForTests } from "@/helpers/lensFetch";

const JSON_REQUEST = {
  body: "{}",
  headers: { "content-type": "application/json" },
  method: "POST"
};

const contentTypes = (fetchMock: ReturnType<typeof vi.fn>): (string | null)[] =>
  fetchMock.mock.calls.map(([, init]) =>
    new Headers(init?.headers).get("content-type")
  );

describe("lensFetch", () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    resetLensFetchForTests();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => new Response("{}"));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sends a guest read as plain text, which needs no preflight", async () => {
    await lensFetch("https://api.example/graphql", JSON_REQUEST);

    expect(contentTypes(fetchMock)).toEqual(["text/plain;charset=UTF-8"]);
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      body: "{}",
      method: "POST"
    });
  });

  it("leaves a signed-in request as it is", async () => {
    const init = {
      ...JSON_REQUEST,
      headers: { ...JSON_REQUEST.headers, "X-Access-Token": "t" }
    };
    await lensFetch("https://api.example/graphql", init);

    expect(fetchMock).toHaveBeenCalledWith("https://api.example/graphql", init);
  });

  it("never sends a mutation in a way that may be repeated", async () => {
    await lensFetch("https://api.example/graphql", {
      ...JSON_REQUEST,
      body: JSON.stringify({ query: "mutation Refresh { refresh }" })
    });

    expect(contentTypes(fetchMock)).toEqual(["application/json"]);
  });

  it("goes back to JSON, and stays there, once plain text is refused", async () => {
    fetchMock.mockImplementationOnce(
      async () => new Response("{}", { status: 415 })
    );

    const response = await lensFetch(
      "https://api.example/graphql",
      JSON_REQUEST
    );
    await lensFetch("https://api.example/graphql", JSON_REQUEST);

    expect(response.status).toBe(200);
    expect(contentTypes(fetchMock)).toEqual([
      "text/plain;charset=UTF-8",
      "application/json",
      "application/json"
    ]);
  });
});
