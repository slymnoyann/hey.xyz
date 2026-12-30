import { afterEach, describe, expect, it, vi } from "vitest";
import { createXPostImageHandler } from "./unfurlHandler.mjs";

const createResponse = () => {
  const res = {
    body: "",
    end(payload) {
      res.body = payload ?? "";
    },
    headers: {},
    setHeader(key, value) {
      res.headers[key.toLowerCase()] = value;
    },
    statusCode: 0
  };

  return res;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("x post image proxy", () => {
  it("returns the PNG from our origin and fetches jf.x.com server-side", async () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0]);
    const fetchMock = vi.fn().mockResolvedValue({
      arrayBuffer: async () => png.buffer,
      headers: new Headers({ "content-type": "image/png" }),
      ok: true,
      status: 200
    });
    vi.stubGlobal("fetch", fetchMock);

    const res = createResponse();
    await createXPostImageHandler()(
      {
        method: "GET",
        url: "/x-post-image/20.png"
      },
      res
    );

    expect(res.statusCode).toBe(200);
    expect(res.headers["content-type"]).toBe("image/png");
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://jf.x.com/images/post/20.png"
    );
  });

  it("rejects an id that is not a status number", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = createResponse();
    await createXPostImageHandler()(
      {
        method: "GET",
        url: "/x-post-image/not-an-id.png"
      },
      res
    );

    expect(res.statusCode).toBe(404);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
