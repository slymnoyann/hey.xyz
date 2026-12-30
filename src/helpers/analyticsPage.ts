const publicPages = new Set([
  "",
  "community",
  "search",
  "stock",
  "premium",
  "my-community",
  "leaderboard",
  "user-rewards",
  "bookmarks",
  "connect",
  "notifications",
  "bridge",
  "wallet",
  "settings",
  "messages",
  "social-payment",
  "how-it-works",
  "developer",
  "bot"
]);
const detailPages = new Set(["g", "posts", "topic", "u", "stock"]);
const tabTypes = new Set(["accounts", "groups", "posts"]);

/** Derive labels only from fixed route and tab names, never user content. */
export const analyticsPage = (pathname: string, search: string) => {
  const [, route, detail] = pathname.split("/");
  const type =
    route === "search" ? new URLSearchParams(search).get("type") : null;
  const tab = type && tabTypes.has(type) ? `?type=${type}` : "";
  if (detailPages.has(route) && detail) return `/${route}/item`;
  return publicPages.has(route) ? `/${route}${tab}` : "/other";
};
