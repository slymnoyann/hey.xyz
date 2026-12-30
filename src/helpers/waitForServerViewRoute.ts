import { keepFirstScreenModule } from "@/helpers/firstScreenModules";
import { isPhone } from "@/helpers/installPrompt";
import { preloadHomeHighlightsChunk } from "@/helpers/prefetchGuestHomeFeed";
import { loadRouteChunkForPath } from "@/helpers/preloadRouteChunkForPath";
import { preloadViewAccountChunk } from "@/helpers/preloadViewAccountChunk";
import { preloadViewGroupChunk } from "@/helpers/preloadViewGroupChunk";
import { preloadViewPostChunk } from "@/helpers/preloadViewPostChunk";
import { isServerViewOnScreen } from "@/helpers/serverViewLayer";

/** A stalled file must not keep the app from starting; it then shows its skeleton. */
const MAX_WAIT_MS = 6000;

const loadPostParts = (): Promise<unknown>[] => [
  keepFirstScreenModule("PostActions", import("@/components/Post/Actions")),
  keepFirstScreenModule(
    "LinkPreviewCard",
    import("@/components/Shared/Post/LinkPreviewCard")
  )
];

const loadRoute = (pathname: string): Promise<unknown>[] => {
  if (pathname === "/") {
    return [
      import("@/components/Home"),
      keepFirstScreenModule("HomeHighlights", preloadHomeHighlightsChunk()),
      ...loadPostParts()
    ];
  }

  if (/^\/posts\/[^/]+\/?$/.test(pathname)) {
    preloadViewPostChunk({ force: true });

    return [
      import("@/components/Post"),
      keepFirstScreenModule(
        "CommentFeed",
        import("@/components/Comment/CommentFeed")
      ),
      ...loadPostParts()
    ];
  }

  if (/^\/(?:u|account)\/[^/]+\/?$/.test(pathname)) {
    preloadViewAccountChunk({ force: true });

    return [
      import("@/components/Account"),
      keepFirstScreenModule(
        "AccountProfileFeeds",
        import("@/components/Account/AccountProfileFeeds")
      ),
      keepFirstScreenModule(
        "FollowUnfollowButton",
        import("@/components/Shared/Account/FollowUnfollowButton")
      ),
      ...loadPostParts()
    ];
  }

  if (/^\/g\/[^/]+\/?$/.test(pathname)) {
    preloadViewGroupChunk({ force: true });

    return [import("@/components/Group"), ...loadPostParts()];
  }

  const routeChunk = loadRouteChunkForPath(pathname);

  return routeChunk ? [routeChunk] : [];
};

/**
 * Starts the code of the page the visitor landed on, next to the shell instead
 * of after React has mounted the route.
 *
 * With the server's page on screen, React's first render waits for that code.
 * Rendering before it arrived drew a full skeleton behind the page, which cost
 * a slow phone two extra renders and kept the takeover waiting. Without it
 * (members, for the most part) the shell shows first and the code follows.
 */
export const waitForServerViewRoute = (): Promise<unknown> => {
  const { pathname } = window.location;
  const isCovered = isServerViewOnScreen();

  // routePreloadPlugin.mjs already fetches a member's home, and the guest feed
  // `loadRoute` lists for it is not theirs.
  if (!isCovered && pathname === "/") {
    return Promise.resolve();
  }

  const code = Promise.allSettled([
    ...loadRoute(pathname),
    // The handoff waits for the bottom menu too; it used to be asked for
    // only after React's first render.
    ...(isPhone()
      ? [
          keepFirstScreenModule(
            "BottomNavigation",
            import("@/components/Shared/Navbar/BottomNavigation")
          )
        ]
      : [])
  ]);

  return isCovered
    ? Promise.race([
        code,
        new Promise((resolve) => {
          window.setTimeout(resolve, MAX_WAIT_MS);
        })
      ])
    : Promise.resolve();
};
