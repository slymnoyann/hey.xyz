import type { PollDurationPresetId } from "@/helpers/pollConstraints";
import type { PayToCollectInput } from "@/indexer/generated";

export type { PollDurationPresetId };

export type CollectActionType = {
  enabled?: boolean;
  payToCollect?: PayToCollectInput;
  collectLimit?: null | number;
  followerOnly?: boolean;
  endsAt?: null | string;
};

export type PollActionType = {
  allowMultipleAnswers: boolean;
  durationPresetId: PollDurationPresetId;
  enabled: boolean;
  options: string[];
};
