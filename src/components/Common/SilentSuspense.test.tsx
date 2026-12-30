import { lazy } from "react";
import { renderToReadableStream } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import logger from "@/helpers/logger";
import SilentSuspense, { SilentBoundary } from "./SilentSuspense";

const readAll = async (stream: ReadableStream<Uint8Array>): Promise<string> =>
  new Response(stream).text();

describe("SilentSuspense", () => {
  it("renders the piece when its chunk loads", async () => {
    const Ok = lazy(async () => ({ default: () => <p>loaded</p> }));
    const stream = await renderToReadableStream(
      <main>
        <SilentSuspense>
          <Ok />
        </SilentSuspense>
      </main>
    );
    await stream.allReady;

    expect(await readAll(stream)).toContain("loaded");
  });

  it("swallows a failed chunk instead of rethrowing to the root", () => {
    const warn = vi.spyOn(logger, "warn").mockImplementation(() => {});
    const boundary = new SilentBoundary({
      children: <p>piece</p>,
      label: "snowfall"
    });

    expect(boundary.render()).toEqual(<p>piece</p>);

    boundary.state = SilentBoundary.getDerivedStateFromError();
    boundary.componentDidCatch(
      new TypeError("Failed to fetch dynamically imported module"),
      { componentStack: "" }
    );

    expect(boundary.render()).toBeNull();
    expect(warn).toHaveBeenCalledOnce();
    warn.mockRestore();
  });
});
