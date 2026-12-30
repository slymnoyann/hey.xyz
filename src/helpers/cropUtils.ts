import type { Area } from "react-easy-crop";

const createImage = (url: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener("load", () => resolve(image));
    image.addEventListener("error", (error) => reject(error));
    image.src = url;
  });

/**
 * Cuts the chosen area out of an image onto a canvas.
 *
 * Only the crop is drawn, scaled down to at most `maxWidth` pixels wide: the
 * old version first painted the whole photo, and a 48 MP phone picture is
 * past the canvas size iOS Safari allows, so the crop came back blank.
 */
const getCroppedImg = async (
  imageSrc: string,
  pixelCrop: Area | null,
  maxWidth = Number.POSITIVE_INFINITY
): Promise<HTMLCanvasElement | null> => {
  if (!pixelCrop || pixelCrop.width <= 0 || pixelCrop.height <= 0) {
    return null;
  }

  const image = await createImage(imageSrc);
  const scale = Math.min(1, maxWidth / pixelCrop.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(pixelCrop.width * scale));
  canvas.height = Math.max(1, Math.round(pixelCrop.height * scale));

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return null;
  }

  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    canvas.width,
    canvas.height
  );

  return canvas;
};

export default getCroppedImg;
