import { Localstorage } from "@/data/storage";
import { readStorageForRender } from "@/helpers/ssr/serverStorage";
import type { StockLoanMarket } from "@/helpers/stockLoan/market";
import type { StockLoanPosition } from "@/helpers/stockLoan/position";
import {
  STOCK_TOKEN_DEFAULT_DECIMALS,
  type StockHolding
} from "@/helpers/tokenizedStockTrade/holdings";

/**
 * What a wallet held when this browser last read it.
 *
 * Reading balances and the loan from Base takes a second or more, and until then
 * the stock pages could only guess: a holder saw the visitor's card, then a grey
 * portfolio, then the portfolio, each pushing the page around. The last answer
 * is kept here and shown at today's prices until the new one arrives. Only pages
 * show it. Nothing that gets signed is ever worked out from it.
 */
interface RememberedWallet {
  /** Token units and their decimals by lowercase contract. */
  held?: Record<string, readonly [units: bigint, decimals: number]>;
  /** Every stock was read, so one missing from `held` is not held. */
  isWhole?: boolean;
  loan?: StockLoanPosition;
  owner: string;
  savedAt: number;
}

/** Past this a wallet is better read again than remembered. */
const MAX_AGE_MS = 30 * 24 * 60 * 60_000;

/** JSON has no bigint, so one travels as text with an "n" behind it. */
const BIGINT_TEXT_PATTERN = /^\d+n$/;
const writeBigint = (_key: string, value: unknown): unknown =>
  typeof value === "bigint" ? `${value}n` : value;
const readBigint = (_key: string, value: unknown): unknown =>
  typeof value === "string" && BIGINT_TEXT_PATTERN.test(value)
    ? BigInt(value.slice(0, -1))
    : value;

const isLoanPosition = (
  loan: Partial<StockLoanPosition> | undefined
): loan is StockLoanPosition =>
  typeof loan?.debt === "bigint" &&
  typeof loan.ethWei === "bigint" &&
  typeof loan.lent === "bigint" &&
  typeof loan.usdcBalance === "bigint" &&
  typeof loan.collateral === "object" &&
  loan.collateral !== null;

const parseWallet = (raw: string | null): RememberedWallet | null => {
  if (!raw) {
    return null;
  }

  try {
    const wallet = JSON.parse(raw, readBigint) as Partial<RememberedWallet>;

    return typeof wallet.owner === "string" &&
      typeof wallet.savedAt === "number"
      ? {
          held: wallet.held,
          isWhole: wallet.isWhole === true,
          loan: isLoanPosition(wallet.loan) ? wallet.loan : undefined,
          owner: wallet.owner,
          savedAt: wallet.savedAt
        }
      : null;
  } catch {
    return null;
  }
};

/** Several rows ask during one render; the text is parsed when it changes. */
let lastRead: { raw: string | null; wallet: RememberedWallet | null } = {
  raw: null,
  wallet: null
};

const recallWallet = (
  owner: string | null | undefined
): RememberedWallet | null => {
  if (!owner) {
    return null;
  }

  const raw = readStorageForRender(Localstorage.StockWallet);

  if (raw !== lastRead.raw) {
    lastRead = { raw, wallet: parseWallet(raw) };
  }

  const { wallet } = lastRead;

  return wallet?.owner === owner.toLowerCase() &&
    Date.now() - wallet.savedAt < MAX_AGE_MS
    ? wallet
    : null;
};

const rememberWallet = (
  owner: string,
  change: Partial<Pick<RememberedWallet, "held" | "isWhole" | "loan">>
): void => {
  const wallet: RememberedWallet = {
    ...recallWallet(owner),
    ...change,
    owner: owner.toLowerCase(),
    savedAt: Date.now()
  };

  try {
    localStorage.setItem(
      Localstorage.StockWallet,
      JSON.stringify(wallet, writeBigint)
    );
  } catch {
    // Storage full or blocked: the next visit waits for Base, as it used to.
  }
};

/** After every balance was read. */
export const rememberStockHoldings = (
  owner: string,
  holdings: readonly StockHolding[]
): void =>
  rememberWallet(owner, {
    held: Object.fromEntries(
      holdings
        .filter(({ balance }) => balance > 0n)
        .map(({ balance, decimals, token }) => [
          token.contractAddress.toLowerCase(),
          [balance, decimals] as const
        ])
    ),
    isWhole: true
  });

/** After one stock's own page read that stock. */
export const rememberStockHolding = (
  owner: string,
  { balance, decimals, token }: StockHolding
): void =>
  rememberWallet(owner, {
    held: {
      ...recallWallet(owner)?.held,
      [token.contractAddress.toLowerCase()]: [balance, decimals]
    }
  });

export const rememberStockLoan = (
  owner: string,
  loan: StockLoanPosition
): void => rememberWallet(owner, { loan });

/** One stock's remembered balance; undefined where it was never read. */
export const recallStockHolding = (
  owner: string | null | undefined,
  token: StockHolding["token"]
): StockHolding | undefined => {
  const wallet = recallWallet(owner);
  const [balance, decimals] =
    wallet?.held?.[token.contractAddress.toLowerCase()] ??
    (wallet?.isWhole ? [0n, STOCK_TOKEN_DEFAULT_DECIMALS] : []);

  return balance === undefined || decimals === undefined
    ? undefined
    : { balance, decimals, token };
};

/** The same for a whole list; undefined until the whole wallet was read. */
export const recallStockHoldings = (
  owner: string | null | undefined,
  tokens: readonly StockHolding["token"][]
): StockHolding[] | undefined =>
  recallWallet(owner)?.isWhole
    ? tokens.flatMap((token) => recallStockHolding(owner, token) ?? [])
    : undefined;

export const recallStockLoan = (
  owner: string | null | undefined
): StockLoanPosition | undefined => recallWallet(owner)?.loan;

/**
 * The outline of the portfolio about to load, for before the prices are here.
 * Null for a wallet this browser has not read in full.
 */
export const recallStockOutline = (
  owner: string | null | undefined
): { count: number; hasLoan: boolean } | null => {
  const wallet = recallWallet(owner);

  return wallet?.isWhole
    ? {
        count: new Set([
          ...Object.entries(wallet.held ?? {}).flatMap(([contract, [units]]) =>
            units > 0n ? contract : []
          ),
          ...Object.keys(wallet.loan?.collateral ?? {})
        ]).size,
        hasLoan: (wallet.loan?.debt ?? 0n) > 0n
      }
    : null;
};

/** What Aave last offered here, so its rows can keep their place while it answers. */
interface StockLoanTerms {
  canBorrow: boolean;
  canLend: boolean;
}

export const rememberStockLoanTerms = ({
  isBorrowable,
  isLendable,
  isRegionAllowed
}: Pick<
  StockLoanMarket,
  "isBorrowable" | "isLendable" | "isRegionAllowed"
>): void => {
  const terms: StockLoanTerms = {
    canBorrow: isRegionAllowed && isBorrowable,
    canLend: isRegionAllowed && isLendable
  };

  try {
    localStorage.setItem(Localstorage.StockLoanTerms, JSON.stringify(terms));
  } catch {
    // The rows then arrive with the answer.
  }
};

const US_TIME_ZONE_PATTERN =
  /^(?:US\/|America\/(?:Adak|Anchorage|Boise|Chicago|Denver|Detroit|Indiana|Juneau|Kentucky|Los_Angeles|Menominee|Metlakatla|New_York|Nome|North_Dakota|Phoenix|Puerto_Rico|Sitka|St_Thomas|Yakutat)\b|Pacific\/(?:Guam|Honolulu|Pago_Pago|Saipan)$)/;

/**
 * Nobody in the United States is offered a loan. A first visit from there would
 * keep a place for buttons that never come, and jump when it is given up. A
 * guess about the layout and nothing else: `isRegionAllowed` decides.
 */
const isInUsTimeZone = (): boolean =>
  US_TIME_ZONE_PATTERN.test(
    new Intl.DateTimeFormat().resolvedOptions().timeZone ?? ""
  );

export const recallStockLoanTerms = (): StockLoanTerms & {
  /** Whether Aave may offer anything here has been said before, or is plain. */
  isKnown: boolean;
} => {
  try {
    const kept = readStorageForRender(Localstorage.StockLoanTerms);
    const terms = JSON.parse(kept ?? "{}") as Partial<StockLoanTerms>;

    return {
      canBorrow: terms.canBorrow === true,
      canLend: terms.canLend === true,
      isKnown: kept !== null || isInUsTimeZone()
    };
  } catch {
    return { canBorrow: false, canLend: false, isKnown: false };
  }
};
