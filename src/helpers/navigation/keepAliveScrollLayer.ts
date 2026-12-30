const KEEP_ALIVE_SCROLL_LAYER_KEY = "hey:keep-alive-scroll-layer";

type KeepAliveScrollLayer = "home" | "profile";

export const rememberKeepAliveScrollLayer = (
  layer: KeepAliveScrollLayer
): void => {
  try {
    sessionStorage.setItem(KEEP_ALIVE_SCROLL_LAYER_KEY, layer);
  } catch {
    //
  }
};

export const getKeepAliveScrollLayer = (): KeepAliveScrollLayer | null => {
  try {
    const value = sessionStorage.getItem(KEEP_ALIVE_SCROLL_LAYER_KEY);
    if (value === "home" || value === "profile") {
      return value;
    }
    return null;
  } catch {
    return null;
  }
};

export const clearKeepAliveScrollLayer = (): void => {
  try {
    sessionStorage.removeItem(KEEP_ALIVE_SCROLL_LAYER_KEY);
  } catch {
    //
  }
};
