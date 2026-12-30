import { lazy, memo, Suspense } from "react";
import GroupLink, {
  useGroupLinkViewTransitionSource
} from "@/components/Shared/Group/GroupLink";
import Button from "@/components/Shared/UI/Button";
import { AvatarImage } from "@/components/Shared/UI/Image";
import { STATIC_IMAGES_URL, TRANSFORMS } from "@/data/constants";
import cn from "@/helpers/cn";
import { GROUP_ICON_SURFACE_CLASS } from "@/helpers/designSystem";
import getAvatar from "@/helpers/getAvatar";
import { hapticSelection } from "@/helpers/haptics";
import humanize from "@/helpers/humanize";
import imageKit from "@/helpers/imageKit";
import { markdownToPlainText } from "@/helpers/markdownToPlainText";
import { groupViewTransitionName } from "@/helpers/navigation/groupFeedViewTransition";
import sanitizeDStorageUrl from "@/helpers/sanitizeDStorageUrl";
import stopEventPropagation from "@/helpers/stopEventPropagation";
import { useLocale } from "@/hooks/useLocale";
import { resolveSuggestedGroupCopy } from "@/i18n/suggestedGroupCatalog";
import type { Locale } from "@/i18n/types";
import type { GroupFragment } from "@/indexer/generated";

const JoinWithRulesCheck = lazy(
  () => import("@/components/Shared/Group/JoinWithRulesCheck")
);

const shortenAddress = (address: string): string =>
  `${address.slice(0, 6)}…${address.slice(-4)}`;

export const resolveCommunityCoverUrl = (
  group: GroupFragment | null
): string => {
  const cover = group?.metadata?.coverPicture?.trim();
  if (cover) {
    const sanitized = sanitizeDStorageUrl(cover);
    if (sanitized && /^https?:\/\//.test(sanitized)) {
      return imageKit(sanitized, TRANSFORMS.COVER_ROW);
    }
  }

  return `${STATIC_IMAGES_URL}/patterns/2.svg`;
};

export const resolveCommunityDisplayName = (
  address: string,
  group: GroupFragment | null,
  fallbackNames?: Record<string, string>,
  locale?: Locale
): string => {
  const localizedName = locale
    ? resolveSuggestedGroupCopy(address, locale)?.name
    : null;

  if (localizedName) {
    return localizedName;
  }

  const metadataName = group?.metadata?.name?.trim();
  if (metadataName) {
    return metadataName;
  }

  return fallbackNames?.[address.toLowerCase()] ?? shortenAddress(address);
};

interface CommunityListAvatarProps {
  address: string;
  compact?: boolean;
  group: GroupFragment | null;
  priority?: boolean;
  showDescription?: boolean;
  size: number;
}

const CommunityListAvatar = ({
  address,
  compact = false,
  group,
  priority = false,
  showDescription = false,
  size
}: CommunityListAvatarProps) => {
  const isViewTransitionSource = useGroupLinkViewTransitionSource();

  return (
    <AvatarImage
      alt=""
      className={cn(
        "shrink-0 rounded-control border border-border-default object-contain",
        GROUP_ICON_SURFACE_CLASS,
        compact ? "size-7 p-0.5" : "size-10 p-1",
        showDescription && "mt-0.5 self-start"
      )}
      height={size}
      loading="lazy"
      priority={priority}
      // Compact sidebar rows are 28px CSS; 2× ≈ 56px. Prefer AVATAR_TINY
      // (w-50) so Lens snapshots stay near icon size — never fetchpriority=high.
      src={getAvatar(
        group,
        compact ? TRANSFORMS.AVATAR_TINY : TRANSFORMS.AVATAR_SMALL
      )}
      style={
        isViewTransitionSource
          ? { viewTransitionName: groupViewTransitionName(address) }
          : undefined
      }
      width={size}
    />
  );
};

interface CommunityCoverListItemProps {
  address: string;
  compact?: boolean;
  fallbackNames?: Record<string, string>;
  group: GroupFragment | null;
  memberCount: number | null;
  onJoined?: () => void;
  /** Avatar + name row without cover art (sidebar). */
  plain?: boolean;
  priority?: boolean;
  showDescription?: boolean;
  showJoinAction?: boolean;
}

const CommunityCoverListItem = ({
  address,
  compact = false,
  fallbackNames,
  group,
  memberCount,
  onJoined,
  plain = false,
  priority = false,
  showDescription = false,
  showJoinAction = false
}: CommunityCoverListItemProps) => {
  const { locale, t } = useLocale();
  const localizedCopy = resolveSuggestedGroupCopy(address, locale);
  const name = resolveCommunityDisplayName(
    address,
    group,
    fallbackNames,
    locale
  );
  const description =
    localizedCopy?.description || group?.metadata?.description?.trim() || "";
  const coverUrl = resolveCommunityCoverUrl(group);
  const isMember = Boolean(group?.operations?.isMember);
  const hasRequestedMembership = Boolean(
    group?.operations?.hasRequestedMembership
  );
  const shouldShowDescription =
    showDescription && !compact && Boolean(description);
  const membersLabel =
    memberCount === null
      ? null
      : memberCount === 1
        ? t("sidebar.popularCommunities.memberSingular").replace(
            "{count}",
            humanize(memberCount)
          )
        : t("sidebar.popularCommunities.memberPlural").replace(
            "{count}",
            humanize(memberCount)
          );

  const renderJoinAction = () => {
    if (!group) {
      return (
        <GroupLink
          address={address}
          aria-label={t("group.join.label")}
          className={cn(
            "inline-flex min-h-9 shrink-0 items-center justify-center rounded-full border border-brand-600",
            "bg-brand-600 px-3 py-1 font-bold text-sm text-white",
            "hover:border-brand-700 hover:bg-brand-700"
          )}
        >
          {t("group.join.label")}
        </GroupLink>
      );
    }

    if (isMember) {
      return (
        <Button
          aria-label={t("group.join.joined")}
          className="shrink-0 border-white/35 text-white hover:bg-white/10"
          disabled
          outline
          size="sm"
        >
          {t("group.join.joined")}
        </Button>
      );
    }

    if (hasRequestedMembership) {
      return (
        <Button
          aria-label={t("group.join.requestSent")}
          className="shrink-0 border-white/35 text-white hover:bg-white/10"
          disabled
          outline
          size="sm"
        >
          {t("group.join.requestSent")}
        </Button>
      );
    }

    return (
      <Suspense
        fallback={
          <Button
            aria-label={t("group.join.label")}
            className="shrink-0"
            disabled
            size="sm"
          >
            {t("group.join.label")}
          </Button>
        }
      >
        <JoinWithRulesCheck
          className="shrink-0"
          group={group}
          onSuccess={onJoined}
          outline={false}
          small
          title={t("group.join.label")}
        />
      </Suspense>
    );
  };

  const avatarSize = plain || compact ? 28 : 40;

  const handleGroupClick = () => {
    hapticSelection();
  };

  if (plain) {
    return (
      <li className="[list-style:none]">
        <GroupLink
          address={address}
          aria-label={name}
          className="flex min-h-11 min-w-0 items-center gap-2.5 rounded-control px-2.5 py-1.5 outline-none transition-colors duration-150 ease-standard hover:bg-surface-hover focus-visible:bg-surface-hover"
          group={group}
          onClick={handleGroupClick}
        >
          <CommunityListAvatar
            address={address}
            compact
            group={group}
            priority={priority}
            size={avatarSize}
          />
          <span className="min-w-0 flex-1">
            <span className="descender-safe block truncate font-bold text-sm text-text-primary leading-tight">
              {name}
            </span>
            {membersLabel ? (
              <span className="mt-0.5 block truncate text-text-secondary text-xs tabular-nums leading-tight">
                {membersLabel}
              </span>
            ) : null}
          </span>
        </GroupLink>
      </li>
    );
  }

  return (
    <li className="[list-style:none]">
      <div
        className={cn(
          "relative isolate flex items-center overflow-hidden rounded-well bg-black ring-1 ring-black/10 ring-inset dark:ring-white/10 dark:brightness-[0.88]",
          compact
            ? "min-h-[2.875rem] gap-2 px-2.5 py-1"
            : shouldShowDescription
              ? "min-h-[5.5rem] gap-3 px-3 py-3.5"
              : "min-h-[4.5rem] gap-3 px-3 py-3"
        )}
      >
        {/* Not a CSS background: those load for every row of the list at once,
            1.2 MB on the community page for the seven rows on a phone screen. */}
        <img
          alt=""
          className="absolute inset-0 size-full object-cover"
          decoding="async"
          loading="lazy"
          src={coverUrl}
        />
        <span
          aria-hidden
          className="absolute inset-0 bg-[linear-gradient(90deg,rgb(15_15_18/0.92)_0%,rgb(15_15_18/0.84)_55%,rgb(15_15_18/0.74)_100%)]"
        />
        <GroupLink
          address={address}
          aria-label={name}
          className={cn(
            "relative z-raised flex min-w-0 flex-1 items-center outline-hidden transition-opacity duration-150 hover:opacity-95 focus-visible:opacity-95",
            compact ? "gap-2" : "gap-3"
          )}
          group={group}
          onClick={handleGroupClick}
        >
          <CommunityListAvatar
            address={address}
            compact={compact}
            group={group}
            priority={priority}
            showDescription={shouldShowDescription}
            size={avatarSize}
          />

          <span className="min-w-0 flex-1">
            <span
              className={cn(
                "block truncate font-bold text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.4)]",
                compact ? "text-sm leading-tight" : "text-sm"
              )}
            >
              {name}
            </span>
            {membersLabel ? (
              <span
                className={cn(
                  "block truncate text-white/80 [text-shadow:0_1px_2px_rgb(0_0_0/0.4)]",
                  compact ? "mt-px text-xs leading-tight" : "mt-0.5 text-xs"
                )}
              >
                {membersLabel}
              </span>
            ) : null}
            {shouldShowDescription ? (
              <span className="mt-1 line-clamp-2 text-white/70 text-xs leading-snug">
                {markdownToPlainText(description)}
              </span>
            ) : null}
          </span>
        </GroupLink>

        {showJoinAction ? (
          <div
            className="relative z-raised shrink-0"
            onClick={stopEventPropagation}
          >
            {renderJoinAction()}
          </div>
        ) : null}
      </div>
    </li>
  );
};

export default memo(CommunityCoverListItem);
