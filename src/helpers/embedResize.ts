const HEY_EMBED_SOURCE = "hey-embed" as const;

interface HeyEmbedResizeMessage {
  height: number;
  source: typeof HEY_EMBED_SOURCE;
  type: "resize";
}

export const isHeyEmbedResizeMessage = (
  data: unknown
): data is HeyEmbedResizeMessage => {
  if (!data || typeof data !== "object") {
    return false;
  }

  const message = data as Record<string, unknown>;

  return (
    message.source === HEY_EMBED_SOURCE &&
    message.type === "resize" &&
    typeof message.height === "number" &&
    Number.isFinite(message.height) &&
    message.height > 0
  );
};

export const postEmbedResizeMessage = (height: number): void => {
  if (typeof window === "undefined" || window.parent === window) {
    return;
  }

  if (!Number.isFinite(height) || height <= 0) {
    return;
  }

  const message: HeyEmbedResizeMessage = {
    height: Math.ceil(height),
    source: HEY_EMBED_SOURCE,
    type: "resize"
  };

  window.parent.postMessage(message, "*");
};
