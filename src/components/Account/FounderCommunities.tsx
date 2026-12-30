import { ChevronRightIcon } from "@heroicons/react/24/outline";
import {
  memo,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from "react";
import GroupLink from "@/components/Shared/Group/GroupLink";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import { GROUP_ICON_SURFACE_CLASS } from "@/helpers/designSystem";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import { withoutHiddenGroups } from "@/helpers/hiddenGroups";
import { FOCUS_RING_CLASS } from "@/helpers/interactionStyles";
import { readProfileBootstrap } from "@/helpers/readProfileBootstrap";
import { scheduleIdle } from "@/helpers/scheduleIdle";
import {
  SURFACE_HOVER_CLASS,
  SURFACE_WELL_FRAMED_CLASS
} from "@/helpers/surfaceLayers";
import { useIsHydrating } from "@/hooks/useIsHydrating";
import { useLocale } from "@/hooks/useLocale";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";
import {
  type FounderGroupFragment,
  GroupsOrderBy,
  type GroupsRequest,
  PageSize,
  useFounderGroupsQuery
} from "@/indexer/generated";

const IDLE_TIMEOUT_MS = 1800;

const SECTION_LABEL_CLASS = "font-semibold text-text-secondary text-xs";

const SCROLLER_CLASS = cn(
  // Keep vertical panning alive so a drag that starts on the pill row still
  // scrolls the page; proximity snap avoids mandatory-snap gesture arbitration.
  "flex snap-x snap-proximity scroll-px-4 gap-2 overflow-x-auto overscroll-x-contain px-4 pb-1 sm:scroll-px-5 sm:px-5 [touch-action:pan-x_pan-y]",
  "[-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
);

const SCROLLER_FADE_CLASS =
  "[mask-image:linear-gradient(to_right,#000_0,#000_calc(100%-3.5rem),transparent)]";

const resolveGroupName = (
  group: FounderGroupFragment,
  locale: Parameters<typeof resolveSuggestedGroupCopy>[1]
): string =>
  resolveSuggestedGroupCopy(group.address, locale)?.name ||
  group.metadata?.name?.trim() ||
  group.address;

/**
 * `owner` is the account that created the community, so an exact owner match is
 * what separates a community this account founded from one it only moderates.
 */
const isFoundedByAddress = (
  group: FounderGroupFragment,
  normalizedAddress: string
): boolean =>
  Boolean(group.owner) && group.owner.toLowerCase() === normalizedAddress;

interface FounderCommunityPillProps {
  group: FounderGroupFragment;
}

const FounderCommunityPill = memo(({ group }: FounderCommunityPillProps) => {
  const { locale } = useLocale();
  const name = resolveGroupName(group, locale);

  return (
    <li className="shrink-0 snap-start">
      <GroupLink
        address={group.address}
        aria-label={name}
        className={cn(
          "flex min-h-9 max-w-[13rem] items-center gap-2.5 py-1 pr-4 pl-1 sm:min-h-11",
          SURFACE_WELL_FRAMED_CLASS,
          SURFACE_HOVER_CLASS,
          FOCUS_RING_CLASS
        )}
        group={group}
      >
        <span
          className={cn(
            "flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-avatar",
            GROUP_ICON_SURFACE_CLASS
          )}
        >
          <AvatarImage
            alt=""
            className="size-full object-contain"
            height={36}
            loading="lazy"
            src={getAvatar(group, TRANSFORMS.AVATAR_SMALL)}
            width={36}
          />
        </span>
        <span className="min-w-0 truncate font-bold text-sm text-text-primary">
          {name}
        </span>
      </GroupLink>
    </li>
  );
});

interface FounderCommunitiesProps {
  address: string;
}

/**
 * Founded communities from the profile page's SSR bootstrap, shaped like the
 * FounderGroups result. `null` when the HTML did not carry them (SPA
 * navigation, older cache): the strip then waits for its own query.
 */
const readBootstrapFounderGroups = (
  address: string
): FounderGroupFragment[] | null => {
  const groups = readProfileBootstrap({ address })?.founderGroups;

  if (!Array.isArray(groups)) {
    return null;
  }

  return groups
    .filter((group) => Boolean(group.address && group.owner))
    .map(
      (group) =>
        ({
          __typename: "Group",
          address: group.address,
          metadata: {
            __typename: "GroupMetadata",
            icon: group.icon ?? null,
            name: group.name ?? ""
          },
          owner: group.owner
        }) as FounderGroupFragment
    );
};

const FounderCommunities = ({ address }: FounderCommunitiesProps) => {
  const { locale, t } = useLocale();
  const scrollerId = useId();
  // A server render (and the hydration of its markup) queries at once, so the
  // strip is in the server HTML and the client reads it from the restored
  // cache. A client boot waits for idle as before.
  const isHydrating = useIsHydrating();
  const [canQuery, setCanQuery] = useState(isHydrating);
  const queriedAddressRef = useRef(isHydrating ? address : null);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const scrollerRef = useRef<HTMLUListElement>(null);
  const normalizedAddress = address.toLowerCase();
  // Painted with the header when the page HTML carried them, so the strip is
  // in place from the first frame instead of pushing the tabs and feed down.
  const bootstrapGroups = useMemo(
    () => readBootstrapFounderGroups(address),
    [address]
  );

  useEffect(() => {
    // Already queried for this address while hydrating server markup.
    if (queriedAddressRef.current === address) {
      return;
    }

    queriedAddressRef.current = null;
    setCanQuery(false);

    return scheduleIdle(() => setCanQuery(true), {
      timeoutMs: IDLE_TIMEOUT_MS
    });
  }, [address]);

  /**
   * The indexer has no owner-only filter, so `managedBy` with `includeOwners`
   * returns every community this address owns or moderates and the founder split
   * happens client-side. One page of 50 covers the communities a profile can own
   * before the strip stops being a useful preview.
   *
   * `GroupsOrderBy.Alphabetical` is deliberately avoided: the indexer rejects it
   * for `managedBy` queries ("for SELECT DISTINCT, ORDER BY expressions must
   * appear in select list"), so the strip sorts the founders itself instead.
   */
  const request: GroupsRequest = useMemo(
    () => ({
      filter: {
        managedBy: {
          address,
          includeOwners: true
        }
      },
      orderBy: GroupsOrderBy.LatestFirst,
      pageSize: PageSize.Fifty
    }),
    [address]
  );

  const { data, loading } = useFounderGroupsQuery({
    fetchPolicy: "cache-first",
    notifyOnNetworkStatusChange: false,
    skip: !canQuery,
    variables: { request }
  });

  const foundedGroups = useMemo(
    () =>
      withoutHiddenGroups(data?.groups?.items ?? bootstrapGroups ?? [])
        .filter((group) => isFoundedByAddress(group, normalizedAddress))
        .sort((first, second) =>
          resolveGroupName(first, locale).localeCompare(
            resolveGroupName(second, locale)
          )
        ),
    [bootstrapGroups, data, locale, normalizedAddress]
  );

  const updateCanScrollNext = useCallback(() => {
    const node = scrollerRef.current;

    if (!node) {
      setCanScrollNext(false);
      return;
    }

    const remaining = node.scrollWidth - node.clientWidth - node.scrollLeft;
    setCanScrollNext(remaining > 8);
  }, []);

  useEffect(() => {
    const node = scrollerRef.current;
    if (!node) {
      return;
    }

    updateCanScrollNext();
    node.addEventListener("scroll", updateCanScrollNext, { passive: true });
    const observer = new ResizeObserver(updateCanScrollNext);
    observer.observe(node);

    return () => {
      node.removeEventListener("scroll", updateCanScrollNext);
      observer.disconnect();
    };
  }, [foundedGroups.length, updateCanScrollNext]);

  const handleScrollNext = () => {
    const node = scrollerRef.current;

    if (!node) {
      return;
    }

    hapticSelection();
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    node.scrollBy({
      behavior: reduceMotion ? "auto" : "smooth",
      left: Math.max(180, Math.round(node.clientWidth * 0.6))
    });
  };

  const isWaitingForQuery = !bootstrapGroups && (!canQuery || loading);

  if (isWaitingForQuery || foundedGroups.length === 0) {
    return null;
  }

  return (
    <section
      aria-label={t("account.foundedCommunities.title")}
      className="mt-4 space-y-2"
    >
      <h2 className={SECTION_LABEL_CLASS}>
        {t("account.foundedCommunities.title")}
      </h2>
      <div className="relative -mx-4 sm:-mx-5">
        <ul
          className={cn(
            SCROLLER_CLASS,
            canScrollNext && SCROLLER_FADE_CLASS,
            canScrollNext && "md:pr-14"
          )}
          id={scrollerId}
          ref={scrollerRef}
        >
          {foundedGroups.map((group) => (
            <FounderCommunityPill group={group} key={group.address} />
          ))}
        </ul>
        {canScrollNext ? (
          <button
            aria-controls={scrollerId}
            aria-label={t("home.feed.suggestedGroups.scrollNext")}
            className={cn(
              "absolute top-1/2 right-2 z-local hidden size-10 -translate-y-1/2 items-center justify-center before:absolute before:-inset-0.5 before:content-[''] md:flex",
              "rounded-full border border-border-default bg-surface-raised text-text-primary",
              "transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover",
              FOCUS_RING_CLASS
            )}
            onClick={handleScrollNext}
            type="button"
          >
            <ChevronRightIcon aria-hidden className="size-icon-md" />
          </button>
        ) : null}
      </div>
    </section>
  );
};

export default memo(FounderCommunities);
