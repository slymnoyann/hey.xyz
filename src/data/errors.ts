export const ERRORS = {
  SignWallet: "Please sign in your wallet.",
  SomethingWentWrong: "Something went wrong!",
  SponsoredTransactionUnavailable:
    "The gas sponsorship for this action is temporarily unavailable. Try again in a moment."
};

export const ONCHAIN_GM_ERRORS = {
  NOT_SUPPORTED: "GM is not supported on this network."
} as const;

export const WALLET_ERRORS = {
  INSUFFICIENT_LENS_ACCOUNT_BALANCE:
    "Insufficient GHO in your Lens account. Top up to continue.",
  NO_ACTIVE_CONNECTION: "No active wallet connection found.",
  SIGNLESS_SESSION_UNHEALTHY:
    "Silent posting is not fully set up. Complete setup to continue.",
  SOCIAL_PAYMENT_DISCONNECTED_TOAST_EN:
    "The fee step couldn't be completed. Try again."
} as const;

export const PREMIUM_ERRORS = {
  CANNOT_GIFT_SELF: "You can't gift Premium to yourself",
  NO_ACTIVE_SUBSCRIPTION:
    "Your Premium subscription is no longer active. Subscribe again instead of upgrading."
} as const;

export const ERROR_NAMES = {
  UnknownError: "UnknownError"
};
