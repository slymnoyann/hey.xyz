import { MAX_UPLOAD_BYTES } from "@/helpers/attachmentUtils";

const UPLOAD_TIMED_OUT_ERROR = "Upload timed out";

const MIN_UPLOAD_TIMEOUT_MS = 2 * 60 * 1000;
const MAX_UPLOAD_TIMEOUT_MS = 10 * 60 * 1000;

export const getUploadTimeoutMs = (file: File): number => {
  if (file.size <= 0) {
    return MIN_UPLOAD_TIMEOUT_MS;
  }

  const ratio = Math.min(file.size / MAX_UPLOAD_BYTES, 1);

  return Math.round(
    MIN_UPLOAD_TIMEOUT_MS +
      ratio * (MAX_UPLOAD_TIMEOUT_MS - MIN_UPLOAD_TIMEOUT_MS)
  );
};

export const isUploadTimedOutError = (error: unknown): boolean =>
  error instanceof Error && error.message === UPLOAD_TIMED_OUT_ERROR;

export const withUploadTimeout = <T>(
  promise: Promise<T>,
  timeoutMs: number
): Promise<T> => {
  if (timeoutMs <= 0) {
    return promise;
  }

  return new Promise<T>((resolve, reject) => {
    const timeoutId = setTimeout(() => {
      reject(new Error(UPLOAD_TIMED_OUT_ERROR));
    }, timeoutMs);

    promise.then(
      (value) => {
        clearTimeout(timeoutId);
        resolve(value);
      },
      (error) => {
        clearTimeout(timeoutId);
        reject(error);
      }
    );
  });
};
