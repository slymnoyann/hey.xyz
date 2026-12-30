interface ReelsImageHandoff {
  src: string;
  uri: string;
}

let handoff: ReelsImageHandoff | null = null;

export const setReelsImageHandoff = (uri: string, src: string): void => {
  if (!uri || !src) {
    return;
  }

  handoff = { src, uri };
};

export const getReelsImageHandoff = (uri: string): string | null => {
  if (!handoff || handoff.uri !== uri || !handoff.src) {
    return null;
  }

  return handoff.src;
};

export const clearReelsImageHandoff = (): void => {
  handoff = null;
};
