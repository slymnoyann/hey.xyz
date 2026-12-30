export interface GifVideoSources {
  /** Progressive MP4 for the same animation; ~10x smaller than the GIF. */
  mp4: string;
  /** First frame, a few KB: something to see while the MP4 loads. */
  poster: string;
}

const GIPHY_ID = /(?:media\.giphy\.com|i\.giphy\.com)\/media\/([A-Za-z0-9]+)\//;

const GIPHY_MP4_HOST = "https://i.giphy.com/media";

/**
 * GIFs are delivered as their original animated file, which is routinely 5–10x
 * the bytes of the same animation as MP4. Giphy already publishes an MP4
 * rendition, so feed tiles can play that in a muted looping `<video>` without a
 * decoder chunk or any transcoding on our side.
 *
 * Returns `null` for every other host. Lens-hosted GIFs have no MP4 rendition,
 * and pointing `<video>` at a GIF URL would download the whole file and then
 * fail to play, so those keep the `<img>` path.
 */
export const getGifVideoSources = (
  uri: string | undefined | null
): GifVideoSources | null => {
  if (!uri) {
    return null;
  }

  const match = uri.match(GIPHY_ID);

  if (!match) {
    return null;
  }

  return {
    mp4: `${GIPHY_MP4_HOST}/${match[1]}/giphy.mp4`,
    poster: `${GIPHY_MP4_HOST}/${match[1]}/giphy_s.gif`
  };
};
