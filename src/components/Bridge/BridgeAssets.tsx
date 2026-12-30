import { ChevronDownIcon } from "@heroicons/react/24/outline";
import {
  type ReactNode,
  type SyntheticEvent,
  useCallback,
  useRef,
  useState
} from "react";
import {
  isNonSquareLogo,
  isValidLogoDimensions,
  prefersDarkLogoPlate
} from "@/helpers/bridge/assetLogo";
import {
  type BridgeAsset,
  bridgeChainLogo,
  bridgeTokenLogo,
  shortNetworkName
} from "@/helpers/bridge/assets";
import { identiconBackground } from "@/helpers/bridge/identicon";
import type { BridgeLeg } from "@/helpers/bridge/transferRecord";
import cn from "@/helpers/cn";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import {
  isLifiNativeToken,
  type LifiChain,
  type LifiToken
} from "@/helpers/lifi/types";

export const PINNED_COIN_KEYS = ["ETH", "WETH", "USDC", "USDT"];
export const FEATURED_CHAIN_IDS = [232, 8453, 42161, 5042, 4663, 1, 10, 137];

export const featuredChainRank = (chainId: number): number => {
  const index = FEATURED_CHAIN_IDS.indexOf(chainId);
  return index === -1 ? FEATURED_CHAIN_IDS.length : index;
};

const MARK_SIZE_CLASS = {
  lg: "size-9",
  md: "size-8",
  sm: "size-7",
  xl: "size-20"
} as const;

const MARK_PIXELS = { lg: 36, md: 32, sm: 28, xl: 80 } as const;

const MARK_LETTER_CLASS = {
  lg: "text-sm",
  md: "text-sm",
  sm: "text-xs",
  xl: "text-3xl"
} as const;

/**
 * Fallback disc for art we do not have. The colour comes from the contract
 * address (see `identiconBackground`) so the same token always looks the same.
 */
const InitialMark = ({
  className,
  seed,
  symbol,
  textClassName
}: {
  className: string;
  seed: string;
  symbol: string;
  textClassName: string;
}) => (
  <span
    aria-hidden
    className={cn(
      "flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
      className,
      textClassName
    )}
    style={{ backgroundColor: identiconBackground(seed) }}
  >
    {symbol.slice(0, 1).toUpperCase()}
  </span>
);

interface AssetMarkProps {
  /** Falls back to the symbol when absent; the address keeps colours stable. */
  seed?: string;
  logoURI: string | null;
  size?: keyof typeof MARK_SIZE_CLASS;
  /** Drawn when the logo does not come, before a letter is. */
  spareLogoURI?: string | null;
  symbol: string;
}

/** A logo from the cache is there before anyone could have missed it. */
const CACHED_WITHIN_MS = 80;

const LOADING = {
  isAtOnce: false,
  logoURI: null,
  nonSquare: false,
  status: "loading"
} as const;

/**
 * Logos that have been on screen. The same one drawn anew, on the next screen of
 * a transfer or in a list, must not start over from its letter.
 */
const drawnLogos = new Map<string, { nonSquare: boolean }>();

const drawnState = (logoURI: string | null) => {
  const drawn = logoURI ? drawnLogos.get(logoURI) : undefined;

  return (
    drawn && { ...drawn, isAtOnce: true, logoURI, status: "loaded" as const }
  );
};

const useRemoteMarkLoaded = (logoURI: string | null) => {
  const [state, setState] = useState<{
    /** It was in the browser's cache: there is nothing to ease in. */
    isAtOnce: boolean;
    logoURI: string | null;
    nonSquare: boolean;
    status: "error" | "loaded" | "loading";
  }>(LOADING);
  // What is known of another logo says nothing about this one.
  const known =
    state.logoURI === logoURI ? state : (drawnState(logoURI) ?? LOADING);

  const inspectNode = useCallback(
    (node: HTMLImageElement, isAtOnce = false) => {
      const isValid = isValidLogoDimensions(
        node.naturalWidth,
        node.naturalHeight
      );

      const nonSquare =
        isValid && isNonSquareLogo(node.naturalWidth, node.naturalHeight);

      if (isValid && logoURI) {
        drawnLogos.set(logoURI, { nonSquare });
      }

      setState({
        isAtOnce,
        logoURI,
        nonSquare,
        status: isValid ? "loaded" : "error"
      });
    },
    [logoURI]
  );

  const shownAtRef = useRef(0);
  const imgRef = useCallback(
    (node: HTMLImageElement | null) => {
      shownAtRef.current = performance.now();

      if (node?.complete && node.naturalWidth > 0) {
        inspectNode(node, true);
      } else if (node && drawnState(logoURI)) {
        // Seen before, and dropped by the browser since: until it is back its
        // letter stands there again, not an empty disc.
        setState({ ...LOADING, logoURI });
      }
    },
    [inspectNode, logoURI]
  );

  const handleLoad = useCallback(
    (event: SyntheticEvent<HTMLImageElement>) => {
      const node = event.currentTarget;
      const isAtOnce =
        performance.now() - shownAtRef.current < CACHED_WITHIN_MS;

      // Loaded is not painted: a large picture left a white disc for a moment.
      void node
        .decode()
        .catch(() => undefined)
        .then(() => inspectNode(node, isAtOnce));
    },
    [inspectNode]
  );

  return {
    handleLoad,
    hasFailed: known.status === "error",
    imgRef,
    isAtOnce: known.isAtOnce,
    isLoaded: known.status === "loaded",
    isNonSquare: known.nonSquare,
    markError: () => setState({ ...LOADING, logoURI, status: "error" }),
    shouldRenderImg: Boolean(logoURI) && known.status !== "error"
  };
};

export const AssetMark = ({
  logoURI: ownLogoURI,
  seed,
  size = "md",
  spareLogoURI = null,
  symbol
}: AssetMarkProps) => {
  const px = MARK_PIXELS[size];
  const own = useRemoteMarkLoaded(ownLogoURI);
  const needsSpare = own.hasFailed || !ownLogoURI;
  const spare = useRemoteMarkLoaded(needsSpare ? spareLogoURI : null);
  const isSpare = needsSpare && spareLogoURI !== null;
  const logoURI = isSpare ? spareLogoURI : ownLogoURI;
  const usesDarkPlate = prefersDarkLogoPlate(logoURI);
  const {
    handleLoad,
    imgRef,
    isAtOnce,
    isLoaded,
    isNonSquare,
    markError,
    shouldRenderImg
  } = isSpare ? spare : own;
  const useContain = usesDarkPlate || isNonSquare;

  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        isLoaded &&
          (usesDarkPlate
            ? "bg-black/85 ring-1 ring-black/10 dark:ring-white/15"
            : "bg-white ring-1 ring-black/8 dark:ring-white/12"),
        MARK_SIZE_CLASS[size]
      )}
    >
      {isLoaded ? null : (
        <InitialMark
          className="size-full"
          seed={seed ?? symbol}
          symbol={symbol}
          textClassName={MARK_LETTER_CLASS[size]}
        />
      )}
      {shouldRenderImg ? (
        <img
          alt=""
          className={cn(
            "absolute inset-0 size-full",
            !isAtOnce && "transition-opacity duration-150 ease-standard",
            useContain ? "object-contain p-0.5" : "rounded-full object-cover",
            usesDarkPlate
              ? "[filter:drop-shadow(0_0_0.5px_rgb(255_255_255/0.35))]"
              : "[filter:drop-shadow(0_0_0.75px_rgb(15_23_42/0.35))]",
            isLoaded ? "opacity-100" : "opacity-0"
          )}
          data-capture-fallback-bg={identiconBackground(seed ?? symbol)}
          data-capture-fallback-label={symbol.slice(0, 1).toUpperCase()}
          // One that has been here before is there with the first frame.
          decoding={isAtOnce ? "sync" : "async"}
          height={px}
          key={logoURI}
          onError={markError}
          onLoad={handleLoad}
          ref={imgRef}
          src={logoURI ?? undefined}
          width={px}
        />
      ) : null}
    </span>
  );
};

/** A network's round mark; the badge on a token's corner, or on its own. */
export const NetworkMark = ({
  className,
  logoURI,
  name,
  seed
}: {
  /** Size, place and ring. */
  className?: string;
  logoURI: string | null;
  name: string;
  seed: string;
}) => {
  const {
    handleLoad,
    imgRef,
    isAtOnce,
    isLoaded,
    isNonSquare,
    markError,
    shouldRenderImg
  } = useRemoteMarkLoaded(logoURI);

  return (
    <span
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        isLoaded && "bg-white",
        className
      )}
    >
      {isLoaded ? null : (
        <InitialMark
          className="size-full"
          seed={seed}
          symbol={name}
          textClassName="text-xs"
        />
      )}
      {shouldRenderImg ? (
        <img
          alt=""
          className={cn(
            "absolute inset-0 size-full",
            !isAtOnce && "transition-opacity duration-150 ease-standard",
            isNonSquare ? "object-contain p-0.5" : "rounded-full object-cover",
            isLoaded ? "opacity-100" : "opacity-0"
          )}
          // One that has been here before is there with the first frame.
          decoding={isAtOnce ? "sync" : "async"}
          height={40}
          onError={markError}
          onLoad={handleLoad}
          ref={imgRef}
          src={logoURI ?? undefined}
          width={40}
        />
      ) : null}
    </span>
  );
};

export const ChainLogo = ({
  chain,
  sizeClassName
}: {
  chain: LifiChain;
  sizeClassName: string;
}) => (
  <NetworkMark
    // A hairline, so a white logo has an edge on a white card.
    className={cn("ring-1 ring-black/8 dark:ring-white/12", sizeClassName)}
    logoURI={bridgeChainLogo(chain)}
    name={chain.name}
    seed={String(chain.id)}
  />
);

/** A network's own coin can go by the network's mark. */
const spareLogo = (tokenAddress: string, chainLogo: string | null) =>
  isLifiNativeToken(tokenAddress) ? chainLogo : null;

/** One end of a transfer: the coin, and the network on its corner. */
export const LegMark = ({
  badgeClassName,
  leg,
  size
}: {
  /** Size and ring. */
  badgeClassName: string;
  leg: BridgeLeg;
  size: "md" | "xl";
}) => (
  <>
    <AssetMark
      logoURI={leg.tokenLogo}
      seed={leg.tokenAddress}
      size={size}
      spareLogoURI={spareLogo(leg.tokenAddress, leg.chainLogo)}
      symbol={leg.symbol}
    />
    <NetworkMark
      className={cn(
        "absolute -right-1 -bottom-1 ring-surface-raised",
        badgeClassName
      )}
      logoURI={leg.chainLogo}
      name={leg.chainName}
      seed={String(leg.chainId)}
    />
  </>
);

/** A token with the network it is on. */
export const TokenOnNetwork = ({
  badgeClassName,
  chain,
  size = "md",
  token
}: {
  /** The ring takes the colour of what the mark stands on. */
  badgeClassName: string;
  chain: LifiChain | null;
  size?: "lg" | "md";
  token: LifiToken | null;
}) => (
  <span className="relative shrink-0">
    <AssetMark
      logoURI={token && bridgeTokenLogo(token)}
      seed={token?.address}
      size={size}
      spareLogoURI={
        token && chain && spareLogo(token.address, bridgeChainLogo(chain))
      }
      symbol={token?.symbol ?? "?"}
    />
    {chain ? (
      <NetworkMark
        className={cn(
          "absolute -right-1 -bottom-1 size-4 ring-2",
          badgeClassName
        )}
        logoURI={bridgeChainLogo(chain)}
        name={chain.name}
        seed={String(chain.id)}
      />
    ) : null}
  </span>
);

const ChipLine = ({
  children,
  className
}: {
  children: ReactNode;
  className: string;
}) => <span className={cn("block truncate", className)}>{children}</span>;

/** What is sent or received, and the way into the list of everything else. */
export const TokenChip = ({
  ariaLabel,
  asset: { chain, token },
  onClick,
  onIntent,
  side
}: {
  ariaLabel: string;
  asset: BridgeAsset;
  onClick: () => void;
  /** About to be opened: a chance to load what the list needs. */
  onIntent?: () => void;
  side: "from" | "to";
}) => (
  <button
    aria-label={`${ariaLabel}: ${token?.symbol ?? "—"}, ${chain.name}`}
    className={cn(
      "inline-flex h-12 max-w-[9.75rem] shrink-0 items-center gap-2.5 rounded-full bg-surface-raised pr-2.5 pl-1.5 text-left shadow-card ring-1 ring-border-subtle ring-inset sm:max-w-[13rem]",
      "transition-[background-color,transform] duration-150 ease-standard hover:bg-surface-hover active:scale-[0.98] motion-reduce:active:scale-100",
      "dark:bg-fill-control dark:shadow-none dark:ring-transparent dark:hover:bg-border-strong",
      FOCUS_RING_CLASS
    )}
    onClick={onClick}
    onFocus={onIntent}
    onPointerDown={onIntent}
    onPointerEnter={onIntent}
    type="button"
  >
    <span data-bridge-mark={side}>
      <TokenOnNetwork
        badgeClassName="ring-surface-raised dark:ring-fill-control"
        chain={chain}
        token={token}
      />
    </span>
    <span className="min-w-0 flex-1">
      <ChipLine className="font-semibold text-sm text-text-primary">
        {token?.symbol ?? "—"}
      </ChipLine>
      <ChipLine className="text-text-secondary text-xs">
        {shortNetworkName(chain.name)}
      </ChipLine>
    </span>
    <ChevronDownIcon
      aria-hidden
      className="size-icon-sm shrink-0 text-text-tertiary"
    />
  </button>
);

export const sortTokens = (tokens: LifiToken[], nativeAddress: string | null) =>
  tokens.toSorted((left, right) => {
    const rank = (token: LifiToken) => {
      if (nativeAddress && token.address.toLowerCase() === nativeAddress) {
        return -1;
      }

      const pinned = PINNED_COIN_KEYS.indexOf(
        (token.coinKey ?? "").toUpperCase()
      );

      return pinned === -1 ? 99 : pinned;
    };
    const delta = rank(left) - rank(right);

    return delta === 0 ? left.symbol.localeCompare(right.symbol) : delta;
  });
