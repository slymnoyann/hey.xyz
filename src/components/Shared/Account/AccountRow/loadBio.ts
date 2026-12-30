type BioModule = typeof import("./Bio");

let loadedBioModule: BioModule | null = null;

/**
 * The bio slot is split into its own chunk (translation + markup), so a list
 * that shows bios can start loading it while its shimmer is still on screen.
 */
export const loadAccountRowBio = (): Promise<BioModule> =>
  import("./Bio").then((module) => {
    loadedBioModule = module;
    return module;
  });

export const preloadAccountRowBio = (): void => {
  void loadAccountRowBio();
};

/**
 * The bio component once its chunk has arrived. `React.lazy` still suspends
 * for a tick on its first render even when the chunk is cached, which paints
 * the placeholder for a frame; a row that mounts after the preload renders the
 * real bio directly instead.
 */
export const getLoadedAccountRowBio = (): BioModule["default"] | null =>
  loadedBioModule?.default ?? null;
