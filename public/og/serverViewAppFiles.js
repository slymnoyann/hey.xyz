// Starts the app's files, which heySvQueueAppFiles() parks in a <template>.
//
// The page is on screen without them. On a slow line they shared it with the
// page's main picture, as did the pictures further down, and a 32 KB photo took
// 4.5 s to arrive. The app has to wait for that same picture before it can take
// over, so letting it go first costs the takeover nothing.
(() => {
  const parked = document.getElementById("_hey_app_files");
  if (!parked) return;

  const held = new Map();
  let limit = 0;
  const start = () => {
    if (!parked.isConnected) return;
    clearTimeout(limit);
    parked.remove();
    // As boot-activate-css.js, which ran before this sheet was in the page.
    for (const sheet of parked.content.querySelectorAll("link[data-hey-defer-css]")) {
      sheet.addEventListener(
        "load",
        () => {
          sheet.media = "all";
          sheet.removeAttribute("data-hey-defer-css");
        },
        { once: true }
      );
      document.head.append(sheet);
    }
    // Added by a script they would run in the order they arrive.
    for (const script of parked.content.querySelectorAll('script[type="module"]')) {
      script.async = false;
    }
    document.body.append(parked.content);
    for (const [img, { src, srcset }] of held) {
      if (img.hasAttribute("src")) continue;
      if (srcset) img.setAttribute("srcset", srcset);
      img.setAttribute("src", src);
    }
  };

  // A fast line has room for both, and waiting would only leave it idle. Safari
  // does not say how fast it is; there the time this document took to arrive does.
  const { downlink } = navigator.connection ?? {};
  const { responseStart = 0 } =
    performance.getEntriesByType("navigation")[0] ?? {};
  const isFast = downlink
    ? downlink >= 5
    : performance.now() - responseStart < 400;

  const picture = document.querySelector(
    '#_hey_sv img[fetchpriority="high"]:not([src^="/logo"])'
  );
  if (
    isFast ||
    !picture ||
    picture.complete ||
    picture.getBoundingClientRect().top > innerHeight
  ) {
    start();
    return;
  }

  // Lazy pictures within a few screens would load now, not on scroll. Their
  // frames have a fixed size, so nothing moves without them.
  for (const img of document.querySelectorAll('#_hey_sv img[loading="lazy"][src]')) {
    if (!img.complete && img.getBoundingClientRect().top > innerHeight) {
      held.set(img, { src: img.getAttribute("src"), srcset: img.getAttribute("srcset") });
      img.removeAttribute("srcset");
      img.removeAttribute("src");
    }
  }

  picture.addEventListener("load", start, { once: true });
  picture.addEventListener("error", start, { once: true });
  // A reader who already taps or scrolls needs the rest now, and a stuck
  // picture must not hold it for good.
  addEventListener("pointerdown", start, {
    capture: true,
    once: true,
    passive: true
  });
  limit = setTimeout(start, 2500);
})();
