/**
 * A loaded picture's size in its own pixels.
 *
 * With `srcset` the browser divides `naturalWidth` by the candidate's density
 * and rounds: a 768x413 file reads as 192x103. The frame built from that was a
 * pixel off the one built from the file, so a post's picture moved, and counted
 * as a new largest paint, when React took over from the server's page. The same
 * address without `srcset` is answered from memory with the real size.
 */
export const readImagePixelSize = (
  image: HTMLImageElement
): { height: number; width: number } => {
  if (image.srcset && image.currentSrc) {
    const probe = new Image();
    probe.src = image.currentSrc;

    if (probe.naturalWidth > 0 && probe.naturalHeight > 0) {
      return { height: probe.naturalHeight, width: probe.naturalWidth };
    }
  }

  return { height: image.naturalHeight, width: image.naturalWidth };
};
