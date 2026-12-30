import { describe, expect, it } from "vitest";
import {
  getAttachmentCellAspect,
  getAttachmentCellClass,
  getAttachmentGridClass,
  getMosaicAspect
} from "@/helpers/attachmentGridLayout";

describe("attachmentGridLayout", () => {
  it("uses square pairs for two images and 3:2 for five", () => {
    expect(getMosaicAspect(2)).toEqual({ aspectHeight: 1, aspectWidth: 2 });
    expect(getMosaicAspect(4)).toEqual({ aspectHeight: 1, aspectWidth: 1 });
    expect(getMosaicAspect(3)).toEqual({ aspectHeight: 2, aspectWidth: 3 });
    expect(getMosaicAspect(5)).toEqual({ aspectHeight: 2, aspectWidth: 3 });
  });
  it("uses a 6-column 3+2 mosaic for five images", () => {
    expect(getAttachmentGridClass(5)).toBe("grid-cols-6 grid-rows-2");
    expect(getAttachmentCellClass(5, 0)).toBe("col-span-2");
    expect(getAttachmentCellClass(5, 2)).toBe("col-span-2");
    expect(getAttachmentCellClass(5, 3)).toBe("col-span-3");
    expect(getAttachmentCellClass(5, 4)).toBe("col-span-3");
  });

  it("keeps a filled 3x2 grid for six images", () => {
    expect(getAttachmentGridClass(6)).toBe("grid-cols-3 grid-rows-2");
    expect(getAttachmentCellClass(6, 0)).toBeUndefined();
  });

  it("sizes five-image cells as three-up then two-up", () => {
    const top = getAttachmentCellAspect(5, 0, 520, 400);
    const bottom = getAttachmentCellAspect(5, 3, 520, 400);

    expect(top.aspectWidth).toBeCloseTo(520 / 3);
    expect(top.aspectHeight).toBe(200);
    expect(bottom.aspectWidth).toBe(260);
    expect(bottom.aspectHeight).toBe(200);
  });
});
