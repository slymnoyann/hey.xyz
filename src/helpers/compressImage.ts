import imageCompression, { type Options } from "browser-image-compression";
import libraryUrl from "browser-image-compression/dist/browser-image-compression.js?url";

const compressImage = (file: File, opts: Options): Promise<File> => {
  return imageCompression(file, {
    exifOrientation: 1,
    // The worker loads its own copy of the library. Its default is a CDN that
    // the CSP blocks; a blob worker needs an absolute URL.
    libURL: new URL(libraryUrl, window.location.href).href,
    useWebWorker: true,
    ...opts
  });
};

export default compressImage;
