/**
 * The steps from guest to active member, as GA4 events. One place, so names
 * and parameters stay the same wherever a step happens (docs/ga4-funnel.md).
 * Never send names, addresses, hashes or text the member wrote.
 */
interface FunnelEvents {
  /** The balance did not cover the network fee of an action. */
  fee_blocked: { action: "comment" | "post" | "quote" | "other" };
  onboarding_step: { action: "close" | "done" | "skip" | "view"; step: string };
  open_login: { surface: string };
  open_signup: { surface: string };
  publish_failed: { kind: PublishKind; reason: FailureReason };
  /** Seen by the indexer, so other people can read it. */
  publish_success: { first_post: "0" | "1"; kind: PublishKind };
  signup_failed: { reason: FailureReason; step: string };
  signup_step: { step: "choose" | "minting" | "success" | "wallet" };
}

export type PublishKind = "comment" | "post" | "quote";

type FailureReason = "balance" | "network" | "other" | "rejected" | "timeout";

/** A coarse bucket; the raw message can hold addresses and never leaves. */
export const failureReason = (error: unknown): FailureReason => {
  const message =
    typeof error === "object" && error && "message" in error
      ? String(error.message)
      : String(error ?? "");

  if (/reject|denied|cancell?ed/i.test(message)) {
    return "rejected";
  }

  if (/insufficient|balance|not enough|top.?up/i.test(message)) {
    return "balance";
  }

  if (/time(d)?.?out/i.test(message)) {
    return "timeout";
  }

  if (/network|fetch|offline|connection/i.test(message)) {
    return "network";
  }

  return "other";
};

export const trackFunnel = <Name extends keyof FunnelEvents>(
  name: Name,
  data: FunnelEvents[Name]
): void => {
  try {
    umami.track(name, data);
  } catch {
    // Analytics must never block the step it measures.
  }
};
