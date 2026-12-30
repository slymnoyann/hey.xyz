import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { rewriteLazyImport } from "../../../server/ssrLazyPlugin.mjs";
import {
  beginServerLazyRecording,
  createSsrLazy,
  endServerLazyRecording,
  preloadSsrLazy
} from "./ssrLazy";

describe("rewriteLazyImport", () => {
  it("routes the named lazy import through ssrLazy with the file id", () => {
    const out = rewriteLazyImport(
      'import { lazy, memo, Suspense } from "react";\nconst A = lazy(() => import("./A"));',
      "src/x/Page.tsx"
    );

    expect(out).toContain('import { memo, Suspense } from "react";');
    expect(out).toContain('__heyCreateSsrLazy("src/x/Page.tsx")');
    expect(out).toContain('const A = lazy(() => import("./A"));');
  });

  it("drops the react import when lazy was its only specifier", () => {
    const out = rewriteLazyImport('import { lazy } from "react";', "src/a.ts");

    expect(out).not.toContain('from "react"');
  });

  it("leaves modules without a lazy import alone", () => {
    expect(
      rewriteLazyImport('import { memo } from "react";', "src/a.ts")
    ).toBeNull();
    expect(
      rewriteLazyImport('import { lazyThing } from "react";', "src/a.ts")
    ).toBeNull();
  });
});

describe("preloadSsrLazy", () => {
  it("loads lazies declared inside other lazy chunks, in rounds", async () => {
    const outer = createSsrLazy("src/test/outer.fixture.ts");
    let inner: ReturnType<ReturnType<typeof createSsrLazy>> | null = null;
    outer(async () => {
      // The inner module declares its own lazy when it runs.
      inner = createSsrLazy("src/test/inner.fixture.ts")(async () => ({
        default: () => createElement("i", null, "inner")
      }));
      return { default: () => null };
    });

    await preloadSsrLazy([
      "src/test/outer.fixture.ts#0",
      "src/test/inner.fixture.ts#0"
    ]);

    expect(inner).not.toBeNull();
    expect(renderToStaticMarkup(createElement(inner as never))).toBe(
      "<i>inner</i>"
    );
    expect(globalThis.window?.__heySsrLazyMissing).toBeUndefined();
  });
});

describe("createSsrLazy", () => {
  it("records rendered lazy components and renders synchronously once loaded", async () => {
    const lazy = createSsrLazy("src/test/ssrLazy.fixture.ts");
    const Hello = lazy(async () => ({
      default: ({ name }: { name: string }) => createElement("b", null, name)
    }));
    lazy(async () => ({ default: () => null }));

    await preloadSsrLazy(["src/test/ssrLazy.fixture.ts#0", "unknown#9"]);

    beginServerLazyRecording();
    // renderToStaticMarkup cannot wait: it only succeeds if the component
    // resolves without suspending.
    const html = renderToStaticMarkup(createElement(Hello, { name: "hey" }));
    const ids = endServerLazyRecording();

    expect(html).toBe("<b>hey</b>");
    expect(ids).toEqual(["src/test/ssrLazy.fixture.ts#0"]);
  });
});
