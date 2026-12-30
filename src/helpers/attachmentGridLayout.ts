import cn from "@/helpers/cn";
import { SURFACE_MEDIA_FRAME_CLASS } from "@/helpers/surfaceLayers";
/** 2px hairline — iOS Photos collage. */
export const ATTACHMENT_MOSAIC_GAP_CLASS = "gap-0.5";

/**
 * Tiles are square, the board around them is round. Rounded one by one, four
 * corners met in the middle and the picture looked bitten.
 */
export const ATTACHMENT_MOSAIC_CELL_RADIUS_CLASS = "overflow-hidden";

/**
 * The hairline lies inside the picture's edge. As a border around it, it stood
 * off dark photos as a pale halo. The clear border keeps the picture's size.
 */
export const ATTACHMENT_MEDIA_SHELL_CLASS = cn(
  "relative h-auto max-w-full shrink-0 overflow-hidden",
  SURFACE_MEDIA_FRAME_CLASS,
  "border-transparent bg-clip-padding",
  "after:pointer-events-none after:absolute after:inset-0 after:z-local after:rounded-[inherit] after:shadow-[inset_0_0_0_1px_rgb(0_0_0/0.08)] dark:after:shadow-[inset_0_0_0_1px_rgb(255_255_255/0.12)]"
);

/**
 * Photos-style collage ratios. 2-up is a pair of squares; 4-up is a square
 * board; 3/5+ use a 3:2 two-row strip so mixed portrait/landscape crop evenly.
 */
export const getMosaicAspect = (
  count: number
): { aspectHeight: number; aspectWidth: number } => {
  if (count === 2) {
    return { aspectHeight: 1, aspectWidth: 2 };
  }

  if (count === 4) {
    return { aspectHeight: 1, aspectWidth: 1 };
  }

  if (count === 3) {
    return { aspectHeight: 2, aspectWidth: 3 };
  }

  return { aspectHeight: 2, aspectWidth: 3 };
};

export const getAttachmentGridClass = (count: number): string => {
  if (count === 1) return "grid-cols-1 grid-rows-1";
  if (count === 2) return "grid-cols-2 grid-rows-1";
  if (count === 3) return "grid-cols-2 grid-rows-2";
  if (count === 4) return "grid-cols-2 grid-rows-2";
  // 3+2 mosaic on a 6-column grid so the bottom row fills width (no empty cell).
  if (count === 5) return "grid-cols-6 grid-rows-2";
  if (count === 6) return "grid-cols-3 grid-rows-2";
  if (count <= 8) return "grid-cols-4 grid-rows-2";
  return "grid-cols-5 grid-rows-2";
};

const getThreeImageCellClass = (index: number): string => {
  if (index === 0) return "col-start-1 row-span-2 row-start-1";
  if (index === 1) return "col-start-2 row-start-1";
  return "col-start-2 row-start-2";
};

const getFiveImageCellClass = (index: number): string => {
  if (index < 3) return "col-span-2";
  return "col-span-3";
};

export const getAttachmentCellClass = (
  count: number,
  index: number
): string | undefined => {
  if (count === 3) return getThreeImageCellClass(index);
  if (count === 5) return getFiveImageCellClass(index);
  return undefined;
};

export const getAttachmentCellAspect = (
  count: number,
  index: number,
  frameAspectWidth: number,
  frameAspectHeight: number
): { aspectHeight: number; aspectWidth: number } => {
  if (count <= 1) {
    return {
      aspectHeight: frameAspectHeight,
      aspectWidth: frameAspectWidth
    };
  }

  if (count === 2) {
    return {
      aspectHeight: frameAspectHeight,
      aspectWidth: frameAspectWidth / 2
    };
  }

  if (count === 3) {
    if (index === 0) {
      return {
        aspectHeight: frameAspectHeight,
        aspectWidth: frameAspectWidth / 2
      };
    }

    return {
      aspectHeight: frameAspectHeight / 2,
      aspectWidth: frameAspectWidth / 2
    };
  }

  if (count === 4) {
    return {
      aspectHeight: frameAspectHeight / 2,
      aspectWidth: frameAspectWidth / 2
    };
  }

  if (count === 5) {
    if (index < 3) {
      return {
        aspectHeight: frameAspectHeight / 2,
        aspectWidth: frameAspectWidth / 3
      };
    }

    return {
      aspectHeight: frameAspectHeight / 2,
      aspectWidth: frameAspectWidth / 2
    };
  }

  if (count === 6) {
    return {
      aspectHeight: frameAspectHeight / 2,
      aspectWidth: frameAspectWidth / 3
    };
  }

  if (count <= 8) {
    return {
      aspectHeight: frameAspectHeight / 2,
      aspectWidth: frameAspectWidth / 4
    };
  }

  return {
    aspectHeight: frameAspectHeight / 2,
    aspectWidth: frameAspectWidth / 5
  };
};
