export const CONTRACTS = {
  /** Lens Action Hub on the Lens chain (post-action modules expect `msg.sender ==` this). */
  actionHub: "0x4596724eA4bA9Cac81CDcD0d1ca860a3a92248b5" as const,
  app: "0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA",
  /**
   * Legacy / collect default token slot. Some older rules used this address for
   * native-like payments; prefer `nativeToken` for Lens native GHO.
   */
  defaultToken: "0x0000000000000000000000000000000000008001",
  /** Lens Chain native token system address (GHO) — same as Palus. */
  nativeToken: "0x000000000000000000000000000000000000800A" as const,
  /**
   * Palus / Lens pin-post account action (one pinned post per account).
   * @see https://github.com/iPaulPro/palus
   */
  pinPostAccountAction: "0x96a66659ca64Fc146Ee0f804cd582AAdA1c93e35" as const,
  /**
   * Orb PollVote unknown post action (Lens mainnet).
   * @see https://github.com/orb-club/orb-on-lens/tree/main/polls
   */
  pollVoteAction: "0x0B9507487800F0c385A240199fDf1d79131E8e25" as const,
  /** Hey Premium subscription (multi-tier, native GHO). */
  premiumSubscription: "0xca5bF1Bc5179936cAe9c60913496B54b77d1B17b" as const,
  /** Lens unknown post action: native GHO social fees (see `SocialPaymentActionUpgradeable`). */
  socialPaymentAction: "0xaEaB214c5E2F44B2dc22Fb426238292B128163C2" as const,
  /** Hey Social Payment post rule V2 — attach on new posts/quotes. */
  socialPaymentPostRule: "0xAF9F4b0586183Ad2EEeF22086835c83A455A2719" as const,
  /** Older post rule kept for embed/feed-gate recognition. */
  socialPaymentPostRuleLegacy:
    "0x4218B7165687efcA2B6bDFF543F18eE8e6d71CD8" as const,
  /** V1 post rule — still on older publications; comments/reposts/quotes keep using it. */
  socialPaymentPostRuleV1:
    "0x9060719480D5A431Dd3CE865a1Da97822288906e" as const,
  /** Previous V2 deploy; keep for feed-gate / earnings on already-attached posts. */
  socialPaymentPostRuleV2Previous:
    "0xd95389272af8D8BaCB81011B85E5ed651ecd0A45" as const,
  /** Hey app username namespace (`@lens/…` usernames). */
  usernameNamespace: "0x1aA55B9042f08f45825dC4b651B64c9F98Af4615" as const
} as const;
