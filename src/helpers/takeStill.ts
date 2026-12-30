/**
 * What a copied node does not bring along is its picture. A video starts over,
 * a lazy image waits to be loaded again, and a photo from this device never
 * comes back: its `blob:` address is taken back as the composer empties.
 */
const paint = (
  source: HTMLImageElement | HTMLVideoElement,
  width: number,
  height: number
): HTMLCanvasElement => {
  const canvas = document.createElement("canvas");
  canvas.className = source.className;
  canvas.style.cssText = source.style.cssText;

  if (width > 0 && height > 0) {
    // As many pixels as are on screen: a camera photo has ten times that.
    const scale = Math.min(
      1,
      window.devicePixelRatio *
        Math.max(source.clientWidth / width, source.clientHeight / height)
    );
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    canvas
      .getContext("2d")
      ?.drawImage(source, 0, 0, canvas.width, canvas.height);
  }

  return canvas;
};

const isTypedInto = (
  node: Element
): node is HTMLInputElement | HTMLTextAreaElement =>
  node instanceof HTMLTextAreaElement ||
  (node instanceof HTMLInputElement && node.type !== "file");

/**
 * Copies what `live` shows right now, and returns the way to put that copy into
 * a frame. For content that is gone before its dialog has left the screen.
 */
export const takeStill = (
  live: HTMLElement
): ((frame: HTMLElement) => void) => {
  const still = live.cloneNode(true) as HTMLElement;
  const originals = [...live.querySelectorAll("*")];
  const copies = [...still.querySelectorAll("*")];
  const scrolled: [Element, number][] = [];

  for (const [index, original] of originals.entries()) {
    const copy = copies[index];

    if (original.scrollTop > 0) {
      scrolled.push([copy, original.scrollTop]);
    }

    if (original instanceof HTMLVideoElement) {
      copy.replaceWith(
        paint(original, original.videoWidth, original.videoHeight)
      );
    } else if (
      original instanceof HTMLImageElement &&
      original.naturalWidth > 0
    ) {
      copy.replaceWith(
        paint(original, original.naturalWidth, original.naturalHeight)
      );
    } else if (isTypedInto(original) && isTypedInto(copy)) {
      copy.value = original.value;
    } else if (original.localName.includes("-")) {
      // The editor's popovers are custom elements: a copy would start up again.
      copy.remove();
    }
  }

  const nodes = [...still.childNodes];

  return (frame) => {
    frame.replaceChildren(...nodes);

    for (const [copy, top] of scrolled) {
      copy.scrollTop = top;
    }
  };
};
