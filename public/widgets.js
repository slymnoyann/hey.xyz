(() => {
  if (window.__heyWidgetsInitialized) {
    return;
  }
  window.__heyWidgetsInitialized = true;

  var HEY_EMBED_SOURCE = "hey-embed";
  var DEFAULT_HEIGHT = 320;
  var SCRIPT_ORIGIN = (() => {
    try {
      var current = document.currentScript;
      if (current && current.src) {
        return new URL(current.src).origin;
      }
    } catch (_error) {
      // Ignore and fall back below.
    }
    return window.location.origin;
  })();

  var ALLOWED_ORIGINS = (() => {
    var origins = {};
    origins[SCRIPT_ORIGIN] = true;
    origins["https://hey.xyz"] = true;
    origins["https://www.hey.xyz"] = true;
    return origins;
  })();

  var framesBySlug = {};

  var isAllowedSlug = (slug) =>
    typeof slug === "string" && /^[A-Za-z0-9]+$/.test(slug);

  var resolveTheme = (value) => (value === "dark" ? "dark" : "light");

  var buildEmbedUrl = (slug, theme) =>
    SCRIPT_ORIGIN +
    "/embed/posts/" +
    encodeURIComponent(slug) +
    "?theme=" +
    encodeURIComponent(theme);

  var createIframe = (slug, theme) => {
    var iframe = document.createElement("iframe");
    iframe.src = buildEmbedUrl(slug, theme);
    iframe.title = "Hey post " + slug;
    iframe.loading = "lazy";
    iframe.setAttribute("scrolling", "no");
    iframe.setAttribute(
      "style",
      "width:100%;max-width:550px;height:" +
        DEFAULT_HEIGHT +
        "px;border:0;overflow:hidden;display:block;border-radius:12px;"
    );
    iframe.setAttribute("data-hey-post", slug);
    iframe.setAttribute("allowtransparency", "true");
    return iframe;
  };

  var hydrateBlockquote = (node) => {
    if (!(node instanceof HTMLElement)) {
      return;
    }
    if (node.getAttribute("data-hey-hydrated") === "1") {
      return;
    }

    var slug = node.getAttribute("data-hey-post");
    if (!isAllowedSlug(slug)) {
      return;
    }

    var theme = resolveTheme(node.getAttribute("data-theme"));
    var iframe = createIframe(slug, theme);
    node.setAttribute("data-hey-hydrated", "1");
    node.replaceChildren(iframe);

    if (!framesBySlug[slug]) {
      framesBySlug[slug] = [];
    }
    framesBySlug[slug].push(iframe);
  };

  var hydrateAll = () => {
    var nodes = document.querySelectorAll(
      "blockquote.hey-embed[data-hey-post]"
    );
    for (var i = 0; i < nodes.length; i += 1) {
      hydrateBlockquote(nodes[i]);
    }
  };

  var handleMessage = (event) => {
    if (!ALLOWED_ORIGINS[event.origin]) {
      return;
    }

    var data = event.data;
    if (
      !data ||
      data.source !== HEY_EMBED_SOURCE ||
      data.type !== "resize" ||
      typeof data.height !== "number" ||
      !isFinite(data.height) ||
      data.height <= 0
    ) {
      return;
    }

    var sourceWindow = event.source;
    var height = Math.ceil(data.height) + "px";

    Object.keys(framesBySlug).forEach((slug) => {
      var frames = framesBySlug[slug] || [];
      for (var i = 0; i < frames.length; i += 1) {
        var frame = frames[i];
        if (frame.contentWindow === sourceWindow) {
          frame.style.height = height;
        }
      }
    });
  };

  window.addEventListener("message", handleMessage, false);

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", hydrateAll, { once: true });
  } else {
    hydrateAll();
  }

  if (typeof MutationObserver !== "undefined") {
    var observer = new MutationObserver(() => {
      hydrateAll();
    });
    observer.observe(document.documentElement, {
      childList: true,
      subtree: true
    });
  }
})();
