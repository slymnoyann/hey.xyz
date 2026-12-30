export const POLL_MIN_OPTIONS = 2;
export const POLL_MAX_OPTIONS = 10;
const POLL_OPTION_MIN_LENGTH = 1;
export const POLL_OPTION_MAX_LENGTH = 25;
const POLL_MAX_DURATION_SECONDS = 7 * 24 * 60 * 60;

export const POLL_DURATION_PRESET_IDS = ["1h", "6h", "1d", "3d", "7d"] as const;

export type PollDurationPresetId = (typeof POLL_DURATION_PRESET_IDS)[number];

const POLL_DURATION_PRESET_SECONDS: Record<PollDurationPresetId, number> = {
  "1d": 24 * 60 * 60,
  "1h": 60 * 60,
  "3d": 3 * 24 * 60 * 60,
  "6h": 6 * 60 * 60,
  "7d": POLL_MAX_DURATION_SECONDS
};

export const DEFAULT_POLL_DURATION_PRESET: PollDurationPresetId = "1d";

export type PollOptionValidationError =
  | "pollDuplicateOptions"
  | "pollOptionCount"
  | "pollOptionLength";

export const normalizePollOptions = (options: string[]): string[] =>
  options.map((option) => option.trim()).filter((option) => option.length > 0);

export const validatePollOptions = (
  options: string[]
): PollOptionValidationError | null => {
  if (options.length < POLL_MIN_OPTIONS || options.length > POLL_MAX_OPTIONS) {
    return "pollOptionCount";
  }

  const hasInvalidLength = options.some(
    (option) =>
      option.length < POLL_OPTION_MIN_LENGTH ||
      option.length > POLL_OPTION_MAX_LENGTH
  );

  if (hasInvalidLength) {
    return "pollOptionLength";
  }

  const uniqueCount = new Set(options).size;
  if (uniqueCount !== options.length) {
    return "pollDuplicateOptions";
  }

  return null;
};

export const getPollEndTimestampSeconds = (
  presetId: PollDurationPresetId,
  nowSeconds: number = Math.floor(Date.now() / 1000)
): number => nowSeconds + POLL_DURATION_PRESET_SECONDS[presetId];
