import { describe, expect, it, vi } from "vitest";
import removeHeyPrerender from "@/helpers/removeHeyPrerender";

describe("removeHeyPrerender", () => {
  it("removes crawler prerender nodes from the provided root", () => {
    const remove = vi.fn();
    const root = {
      querySelectorAll: (selector: string) => {
        expect(selector).toBe(
          "[data-hey-prerender], [data-hey-watch-video], [data-hey-breadcrumbs], [data-hey-content-image], [data-hey-cover-image]"
        );
        return [{ remove }];
      }
    } as unknown as ParentNode;

    removeHeyPrerender(root);

    expect(remove).toHaveBeenCalledTimes(1);
  });

  it("no-ops when root is null", () => {
    expect(() => removeHeyPrerender(null)).not.toThrow();
  });
});
