import type { Src } from "@livepeer/react";

type LivepeerSrcInput = string | undefined | null;
type LivepeerExternalModule = typeof import("@livepeer/react/external");

let getSrcFn: ((input: LivepeerSrcInput) => Src[] | null) | null = null;
let livepeerExternalPromise: Promise<LivepeerExternalModule> | null = null;

const loadLivepeerExternal = (): Promise<LivepeerExternalModule> => {
  livepeerExternalPromise ??= import("@livepeer/react/external");
  return livepeerExternalPromise;
};

/** Start the Livepeer `getSrc` chunk without waiting for a URI. */
export const warmLivepeerSrcModule = (): void => {
  void loadLivepeerExternal();
};

export const resolveLazyLivepeerSrc = async (
  input: LivepeerSrcInput
): Promise<Src[]> => {
  if (!input) {
    return [];
  }

  if (!getSrcFn) {
    const module = await loadLivepeerExternal();
    getSrcFn = module.getSrc;
  }

  return getSrcFn(input) ?? [];
};
