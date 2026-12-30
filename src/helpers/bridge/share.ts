import type { AmountEntry } from "@/helpers/bridge/amountEntry";
import type { BridgePair } from "@/helpers/bridge/assets";
import { formatBridgeTime, toUnits } from "@/helpers/bridge/format";
import type { BridgeLeg } from "@/helpers/bridge/transferRecord";
import { formatLocaleNumber } from "@/helpers/intl/formatLocaleNumber";
import type { Locale } from "@/i18n/types";

/**
 * What is shared about a transfer is English whatever the app's language, like
 * trade receipts and the stock portfolio: the feed reads it, not only its
 * author, and a Turkish decimal comma has no place in an English sentence.
 */
const SHARE_LOCALE: Locale = "en";

const BRIDGE_URL = "https://hey.xyz/bridge";

/** Four figures are enough to be impressed by. */
export const formatShareAmount = ({
  amount,
  decimals
}: Pick<BridgeLeg, "amount" | "decimals">): string => {
  const units = toUnits(BigInt(amount), decimals);

  return formatLocaleNumber(
    units,
    units >= 1 ? { maximumFractionDigits: 2 } : { maximumSignificantDigits: 4 },
    SHARE_LOCALE
  );
};

export const formatShareTime = (seconds: number): string =>
  formatBridgeTime(seconds, SHARE_LOCALE, "long");

/** What a post about a finished transfer starts with. */
export const buildBridgeShareText = ({
  from,
  networks = 1,
  seconds,
  to
}: {
  from: BridgeLeg;
  /** How many one deposit of gas went to. */
  networks?: number;
  /** Null when nobody saw how long it took. */
  seconds: number | null;
  to: BridgeLeg;
}): string => {
  const paid = `${formatShareAmount(from)} $${from.symbol}`;
  const received = `${formatShareAmount(to)} $${to.symbol}`;
  const time = seconds === null ? "" : ` in ${formatShareTime(seconds)}`;

  return `${
    networks > 1
      ? `Filled up gas on ${networks} networks with one transaction${time}.`
      : from.chainId === to.chainId
        ? `Swapped ${paid} for ${received} on ${to.chainName}${time}.`
        : `Sent ${paid} from ${from.chainName}, got ${received} on ${to.chainName}${time}.`
  }\nHey takes no fee: ${BRIDGE_URL}`;
};

/** What goes with a link to a form that is filled in. */
export const buildBridgeInviteText = (
  { from, to }: BridgePair,
  entry: AmountEntry
): string => {
  const isTyped = Number(entry.text) > 0;
  const side = entry.side === "from" ? from : to;
  const symbol = side.token?.symbol ?? "";
  const amount = isTyped
    ? entry.unit === "usd"
      ? `$${entry.text} of ${symbol}`
      : `${entry.text} ${symbol}`
    : symbol;
  const sent = entry.side === "from" ? amount : (from.token?.symbol ?? "");
  const got = entry.side === "to" ? amount : (to.token?.symbol ?? "");

  return from.chain.id === to.chain.id
    ? `Swap ${sent} for ${got} on ${to.chain.name}. Hey takes no fee.`
    : `Send ${sent} from ${from.chain.name}, get ${got} on ${to.chain.name}. Hey takes no fee.`;
};

export const buildGasInviteText = (networks: number): string =>
  networks > 1
    ? `Fill up gas on ${networks} networks with one transaction. Hey takes no fee.`
    : "Fill up gas on any network with one transaction. Hey takes no fee.";
