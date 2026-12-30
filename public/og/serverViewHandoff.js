// Server view → React handoff, inlined by heyServerViewHandoffScript().
//
// The layer (#_hey_sv) stays in front until React has painted the exact same
// page underneath: styles and fonts ready, no skeletons/pulse placeholders,
// visible images decoded, navigation mounted, and the top visible post aligned
// to the same pixel. The swap waits for any scroll/wheel/touch/pointer gesture
// or text selection to finish, then removes the layer atomically in one frame
// so there is zero ghosting, double-blending, or scroll jump.
(() => {
  const sv = document.getElementById("_hey_sv");
  if (!sv) return;

  const t0 = performance.now();
  const root = () => document.getElementById("_hey_root");
  const failed = () =>
    document.documentElement.hasAttribute("data-hey-app-failed");
  const sheetReady = () => {
    const link = document.querySelector(
      'link[rel="stylesheet"][href*="/assets/index-"]'
    );
    return !link || Boolean(link.sheet);
  };

  let fontsReady = !document.fonts || document.fonts.status === "loaded";
  if (!fontsReady && document.fonts?.ready) {
    document.fonts.ready.then(
      () => {
        fontsReady = true;
      },
      () => {
        fontsReady = true;
      }
    );
  }

  const SCROLLERS = ".main-scroll-column,[data-detail-overlay-port]";
  const scrollerOf = (scope) => {
    for (const el of scope.querySelectorAll(SCROLLERS)) {
      if (el.scrollHeight > el.clientHeight + 1) return el;
    }
    return scope.querySelector(SCROLLERS);
  };
  // Found once: reading scroll sizes forces a layout of both trees.
  let appScrollerCache = null;
  const appScroller = () => {
    if (appScrollerCache?.isConnected) return appScrollerCache;
    const found = scrollerOf(root() || document);
    if (found && found.scrollHeight > found.clientHeight + 1) {
      appScrollerCache = found;
    }
    return found || document.scrollingElement;
  };
  const onScreen = (el) => {
    const r = el.getBoundingClientRect();
    return (
      r.width > 0 &&
      r.height > 0 &&
      r.bottom > 0 &&
      r.right > 0 &&
      r.top < innerHeight &&
      r.left < innerWidth
    );
  };

  // Track visible images whose decode() has finished so we never swap onto a
  // frame where an image is complete in memory but not yet decoded for paint.
  const decodedImgs = new WeakSet();
  const decodingImgs = new WeakSet();
  const ensureDecoded = (img) => {
    if (decodedImgs.has(img)) return true;
    if (!img.complete) return false;
    if (img.naturalWidth === 0 || typeof img.decode !== "function") {
      decodedImgs.add(img);
      return true;
    }
    if (!decodingImgs.has(img)) {
      decodingImgs.add(img);
      img.decode().then(
        () => decodedImgs.add(img),
        () => decodedImgs.add(img)
      );
    }
    return false;
  };

  const hasVisibleNav = (scope) => {
    for (const el of scope.querySelectorAll("nav")) {
      if (onScreen(el)) return true;
    }
    return false;
  };

  // React's page exists (it may still be loading parts of it).
  const waitMode = sv.dataset.svWait || "article";
  const structured = () => {
    if (!sheetReady()) return false;
    const app = root();
    if (!app) return false;
    if (waitMode === "content") {
      return Boolean(
        app.querySelector(
          'article:not([aria-busy="true"]),h1,main,[data-motion-settled]'
        )
      );
    }
    return Boolean(app.querySelector('article:not([aria-busy="true"])'));
  };

  // …and what is on screen is final and visually complete.
  const painted = (now, structuredAt) => {
    const app = root();
    if (!app) return false;
    // Every picture starts decoding on the first check. Stopping at the first
    // one that was not ready took them one per check, 0.7 s for a home screen.
    let decoded = true;
    for (const img of app.querySelectorAll("img")) {
      if (onScreen(img) && !ensureDecoded(img)) decoded = false;
    }
    if (!decoded) return false;
    if (!fontsReady && now - structuredAt < 1500) return false;
    for (const el of app.querySelectorAll(
      '.shimmer,[aria-busy="true"],.animate-pulse'
    )) {
      // These load on their own schedule (a translation, an on-chain amount at
      // the end of a fixed-height row); nothing around them moves.
      if (onScreen(el) && !el.closest("[data-translate-slot],[data-late-slot]"))
        return false;
    }
    if (hasVisibleNav(sv) && !hasVisibleNav(app)) return false;
    return true;
  };

  // The reader's position in the layer: its scroller, and the post at the
  // top of the screen with its offset.
  const layerScroller = () => {
    const inner = scrollerOf(sv);
    return inner && inner.scrollTop > 0 ? inner : sv;
  };
  const topPost = () => {
    for (const el of sv.querySelectorAll("[data-feed-post-id]")) {
      const r = el.getBoundingClientRect();
      if (r.bottom > 64) return { id: el.dataset.feedPostId, top: r.top };
    }
    return null;
  };

  const syncScroll = (anchor) => {
    const from = layerScroller();
    const to = appScroller();
    if (!to) return;
    if (to.scrollTop !== from.scrollTop) to.scrollTop = from.scrollTop;
    // Side columns (desktop sidebar) scroll on their own: same class, same offset.
    const columns = [...(root()?.querySelectorAll(".overflow-y-auto") ?? [])];
    for (const el of sv.querySelectorAll(".overflow-y-auto")) {
      if (el === from || el.scrollTop === 0) continue;
      const twin = columns.find((c) => c.className === el.className);
      if (twin) twin.scrollTop = el.scrollTop;
    }
    if (!anchor) return;
    const post = topPost();
    if (!post) return;
    const twin = root()?.querySelector(
      `[data-feed-post-id="${CSS.escape(post.id)}"]`
    );
    if (twin && from.scrollTop >= 8) {
      to.scrollTop += twin.getBoundingClientRect().top - post.top;
    }
  };

  // Verify the top visible post (or main article on post detail) sits at the
  // exact same vertical position in React as in the server view, even before
  // scrolling, so deferred header sections (bio, founder communities, etc.)
  // never cause a jump on swap.
  // Pages whose copy is only approximate (`data-sv-loose`) never line up to the
  // pixel.
  const aligned = () => {
    if (sv.hasAttribute("data-sv-loose")) return true;
    const app = root();
    if (!app) return false;
    const post = topPost();
    if (post) {
      const twin = app.querySelector(
        `[data-feed-post-id="${CSS.escape(post.id)}"]`
      );
      return (
        Boolean(twin) && Math.abs(twin.getBoundingClientRect().top - post.top) < 3
      );
    }
    const svArticle = sv.querySelector("article");
    const appArticle = app.querySelector('article:not([aria-busy="true"])');
    if (svArticle && appArticle && onScreen(svArticle)) {
      return (
        Math.abs(
          appArticle.getBoundingClientRect().top -
            svArticle.getBoundingClientRect().top
        ) < 3
      );
    }
    return true;
  };

  // Active interaction keeps the layer: swapping mid-scroll, mid-click, or
  // while selecting text would break momentum, swallow a click, or drop selection.
  let lastScroll = 0;
  let touching = false;
  let pointerDown = false;
  // A control tapped before React is here is dimmed: it has been heard, and is
  // answered when React comes. On a slow phone that takes seconds, and a tap
  // with no reaction at all looked like a dead page.
  const TAP_WAIT_MS = 10000;
  let pendingTap = null;
  const setPendingTap = (tap) => {
    pendingTap?.target.removeAttribute("data-sv-pending");
    pendingTap = tap;
    tap?.target.setAttribute("data-sv-pending", "");
  };
  const hasSelection = () => {
    const sel = window.getSelection?.();
    return Boolean(
      sel && !sel.isCollapsed && sel.anchorNode && sv.contains(sel.anchorNode)
    );
  };
  const busy = () =>
    touching ||
    pointerDown ||
    performance.now() - lastScroll < 180 ||
    hasSelection();
  const onScrollActivity = () => {
    lastScroll = performance.now();
    setPendingTap(null);
  };
  sv.addEventListener("scroll", onScrollActivity, {
    capture: true,
    passive: true
  });
  sv.addEventListener("wheel", onScrollActivity, {
    capture: true,
    passive: true
  });
  sv.addEventListener("touchstart", () => (touching = true), { passive: true });
  const releaseTouch = () => {
    touching = false;
    lastScroll = performance.now();
  };
  sv.addEventListener("touchend", releaseTouch, { passive: true });
  sv.addEventListener("touchcancel", releaseTouch, { passive: true });
  sv.addEventListener("pointerdown", () => (pointerDown = true), {
    capture: true,
    passive: true
  });
  const releasePointer = () => {
    pointerDown = false;
  };
  window.addEventListener("pointerup", releasePointer, {
    capture: true,
    passive: true
  });
  window.addEventListener("pointercancel", releasePointer, {
    capture: true,
    passive: true
  });

  let done = false;
  const finish = () => {
    window.removeEventListener("pointerup", releasePointer, true);
    window.removeEventListener("pointercancel", releasePointer, true);
    sv.remove();
    document.getElementById("hey-sv-style")?.remove();
    performance.mark("hey-takeover");
    window.dispatchEvent(new Event("hey:takeover"));
  };
  const swap = (after) => {
    if (done) return;
    done = true;
    syncScroll(true);
    const target = appScroller()?.scrollTop ?? 0;
    // Atomic 1-frame removal: avoids opacity crossfade ghosting and ensures
    // scrolling or clicking immediately lands on the live React tree.
    finish();
    if (after) after();
    if (target > 0) {
      const keepScroll = () => {
        const to = appScroller();
        if (to && to.scrollTop === 0) to.scrollTop = target;
      };
      requestAnimationFrame(() => {
        keepScroll();
        requestAnimationFrame(keepScroll);
      });
    }
  };

  // A tap once React has the page: hand over now and replay it on the app's
  // element at the same point (same layout, same place).
  const replayAt = (x, y) => () => {
    const el = document.elementFromPoint(x, y);
    const field = el?.closest("input,textarea,select,[contenteditable]");
    if (field) field.focus();
    else el?.click();
  };
  sv.addEventListener(
    "click",
    (event) => {
      if (done) return;
      const target = event.target.closest(
        'a[href],button,[role="button"],[role="tab"],[role="link"],[role="menuitem"],[role="switch"],input,textarea,select,label,summary'
      );
      if (!target) return;
      if (structured()) {
        event.preventDefault();
        event.stopPropagation();
        swap(replayAt(event.clientX, event.clientY));
        return;
      }
      // Links still work on their own; anything else waits a moment for React.
      if (!target.matches("a[href]")) {
        event.preventDefault();
        setPendingTap({
          at: performance.now(),
          target,
          x: event.clientX,
          y: event.clientY
        });
      }
    },
    true
  );

  // A loose copy (a text page, a header written by hand) is not what React
  // draws, so a skeleton under it is no step back: holding React until its slow
  // data was in kept the working page from the reader for all four seconds.
  const patience = sv.hasAttribute("data-sv-loose") ? 900 : 4000;
  let structuredAt = 0;
  const tick = () => {
    if (done || !sv.isConnected || failed()) return;
    const now = performance.now();
    if (structured()) {
      structuredAt ||= now;
      if (pendingTap && now - pendingTap.at < TAP_WAIT_MS) {
        const { x, y } = pendingTap;
        setPendingTap(null);
        swap(replayAt(x, y));
        return;
      }
      setPendingTap(null);
      if (!busy()) {
        // Behind the layer, React follows the reader before it is shown.
        syncScroll(true);
        const settled = painted(now, structuredAt) && aligned();
        if (settled || now - structuredAt > patience) {
          swap();
          return;
        }
      }
    } else if (
      now - t0 > 10000 &&
      root()?.firstElementChild &&
      sheetReady() &&
      !busy()
    ) {
      // React is up but shows something else (an empty or private page).
      swap();
      return;
    }
    schedule(structuredAt ? 32 : 100);
  };
  // Checks run inside an animation frame: the rects they read are the layout
  // the frame computes anyway, instead of a forced one of both trees per check.
  const schedule = (delay) =>
    setTimeout(() => requestAnimationFrame(tick), delay);

  // Text for search engines (`data-sv-covered`) stays behind the splash and
  // leaves with it: from the logo, the reader goes straight to React's page.
  const splash = document.getElementById("_hey_boot");
  if (splash && sv.hasAttribute("data-sv-covered")) {
    const observer = new MutationObserver(() => {
      const isUp =
        splash.isConnected && !splash.classList.contains("hey-boot--exiting");
      // The app never came: the text is the page now.
      if (isUp || failed()) return;
      observer.disconnect();
      swap();
    });
    observer.observe(splash, { attributeFilter: ["class"] });
    observer.observe(splash.parentNode, { childList: true });
    return;
  }
  requestAnimationFrame(tick);
})();
