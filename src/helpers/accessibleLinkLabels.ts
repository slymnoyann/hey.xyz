/**
 * Names for links whose visible text alone is ambiguous (axe
 * `identical-links-same-purpose`). A repeated label such as "3 Kas" or "Hey"
 * must still name a single destination in a screen reader's link list.
 */

/**
 * Trail root is the site name; "${name} — ${home}" keeps it apart from a
 * profile whose display name is also the site name. Deeper crumbs keep the
 * account or group name they already show.
 */
export const buildBreadcrumbLinkLabel = (
  index: number,
  name: string,
  homeLabel: string
): string =>
  index === 0 && homeLabel !== "" ? `${name} — ${homeLabel}` : name;

/**
 * Relative timestamps repeat across a feed ("2 sa.", "3 Kas"). The absolute
 * date/time plus the author handle makes each one a distinct destination.
 */
export const buildPostTimestampLinkLabel = (
  absoluteTimestamp: string,
  username: string
): string => {
  const author = username.trim() === "" ? "" : ` · @${username.trim()}`;

  return `${absoluteTimestamp}${author}`;
};
