import { lazy, Suspense } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { firstScreenModule, keepFirstScreenModule } from "./firstScreenModules";

describe("firstScreenModule", () => {
  it("renders a kept module without a fallback", async () => {
    await keepFirstScreenModule(
      "CommentFeed",
      Promise.resolve({ default: () => <p>comments</p> })
    );
    const load = vi.fn();
    const Lazy = lazy(() => firstScreenModule("CommentFeed", load));

    expect(
      renderToString(
        <Suspense fallback="skeleton">
          <Lazy />
        </Suspense>
      )
    ).toContain("comments");
    expect(load).not.toHaveBeenCalled();
  });

  it("stays synchronous through a chained then, as the build's wrapper does", async () => {
    await keepFirstScreenModule(
      "CommentFeed",
      Promise.resolve({ default: () => <p>comments</p> })
    );
    const load = async () => ({ default: () => <p>late</p> });
    const Lazy = lazy(() =>
      firstScreenModule("CommentFeed", load).then((module) => module)
    );

    expect(
      renderToString(
        <Suspense fallback="skeleton">
          <Lazy />
        </Suspense>
      )
    ).toContain("comments");
  });

  it("imports what was not kept", async () => {
    const load = vi.fn(async () => ({ default: () => null }));

    await firstScreenModule("LinkPreviewCard", load);

    expect(load).toHaveBeenCalledOnce();
  });
});
