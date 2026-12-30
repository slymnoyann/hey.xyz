interface VitalsState {
  cls: number;
  clsSource: string | null;
  fcp: number | null;
  inp: number;
  inpTarget: string | null;
  lcp: number | null;
  lcpElement: string | null;
  tbt: number;
  ttfb: number | null;
}

/** One page view in five is enough to see a regression without flooding GA. */
const SAMPLE_RATE = 0.2;

/** Report at most once per document, even if both hide events fire. */
let reported = false;

const readNavigationTiming = (): {
  fcp: number | null;
  ttfb: number | null;
} => {
  let fcp: number | null = null;
  let ttfb: number | null = null;

  try {
    const paint = performance.getEntriesByName("first-contentful-paint")[0];

    if (paint) {
      fcp = Math.round(paint.startTime);
    }

    const navigation = performance.getEntriesByType("navigation")[0] as
      | PerformanceNavigationTiming
      | undefined;

    if (navigation) {
      ttfb = Math.round(navigation.responseStart);
    }
  } catch {
    //
  }

  return { fcp, ttfb };
};

const describeElement = (
  element: Element | null | undefined
): string | null => {
  if (!element || !(element instanceof Element)) {
    return null;
  }

  const id = element.id ? `#${element.id}` : "";
  const classes =
    typeof element.className === "string" && element.className.trim()
      ? `.${element.className.trim().split(/\s+/).slice(0, 3).join(".")}`
      : "";
  const tag = element.tagName.toLowerCase();

  return `${tag}${id}${classes}`.slice(0, 120);
};

const readPageType = (pathname: string): string => {
  if (pathname === "/") {
    return "feed";
  }

  if (pathname.startsWith("/u/") || pathname.startsWith("/account/")) {
    return "profile";
  }

  if (pathname.startsWith("/posts/")) {
    return "post";
  }

  if (pathname.startsWith("/notifications")) {
    return "notifications";
  }

  return "other";
};

const readConnectionType = (): string | null => {
  try {
    const connection = (
      navigator as Navigator & {
        connection?: { effectiveType?: string };
      }
    ).connection;

    return connection?.effectiveType ?? null;
  } catch {
    return null;
  }
};

const readHasSession = (): boolean => {
  try {
    const raw = localStorage.getItem("auth.store");

    return Boolean(
      raw?.includes('"accessToken"') && !raw.includes('"accessToken":null')
    );
  } catch {
    return false;
  }
};

type ObservedEntryType =
  | "event"
  | "largest-contentful-paint"
  | "layout-shift"
  | "longtask";

const observe = (
  type: ObservedEntryType,
  onEntry: (entry: PerformanceEntry) => void
): void => {
  try {
    const observer = new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        onEntry(entry);
      }
    });

    observer.observe({ buffered: true, type });
  } catch {
    // Unsupported entry type: keep the metrics we already have.
  }
};

const send = (state: VitalsState): void => {
  if (reported) {
    return;
  }

  reported = true;

  try {
    umami.track("perf_vitals", {
      auth: readHasSession() ? "1" : "0",
      cls: Math.round(state.cls * 1000) / 1000,
      cls_source: state.clsSource,
      connection: readConnectionType(),
      device: window.matchMedia("(pointer: coarse)").matches
        ? "mobile"
        : "desktop",
      fcp: state.fcp,
      inp: state.inp,
      inp_target: state.inpTarget,
      lcp: state.lcp,
      lcp_element: state.lcpElement,
      page_type: readPageType(window.location.pathname),
      path: window.location.pathname,
      tbt: state.tbt,
      ttfb: state.ttfb
    });
  } catch {
    //
  }
};

/**
 * Field Core Web Vitals for the cold document.
 *
 * Navigation latency is already covered by `nav_` events; this fills the gap
 * for LCP/INP/CLS/TBT, which Lighthouse cannot measure on real devices.
 * Observers register on idle so they never compete with the LCP image, and
 * entries are buffered, so nothing measured before registration is lost.
 */
export const initWebVitals = (): void => {
  if (
    typeof window === "undefined" ||
    typeof PerformanceObserver === "undefined" ||
    !import.meta.env.PROD
  ) {
    return;
  }

  if (Math.random() > SAMPLE_RATE) {
    return;
  }

  const state: VitalsState = {
    cls: 0,
    clsSource: null,
    fcp: null,
    inp: 0,
    inpTarget: null,
    lcp: null,
    lcpElement: null,
    tbt: 0,
    ttfb: null
  };
  const interactionDurations = new Map<number, number>();
  const interactionTargets = new Map<number, string>();

  observe("largest-contentful-paint", (entry) => {
    state.lcp = Math.round(entry.startTime);
    const lcpEntry = entry as PerformanceEntry & { element?: Element };
    state.lcpElement = describeElement(lcpEntry.element ?? null);
  });

  observe("layout-shift", (entry) => {
    const shift = entry as PerformanceEntry & {
      hadRecentInput?: boolean;
      sources?: Array<{ node?: Element }>;
      value?: number;
    };

    if (shift.hadRecentInput) {
      return;
    }

    const value = shift.value ?? 0;
    state.cls += value;

    if (value >= 0.01 && shift.sources?.[0]?.node) {
      state.clsSource = describeElement(shift.sources[0].node);
    }
  });

  observe("longtask", (entry) => {
    state.tbt += Math.max(0, entry.duration - 50);
  });

  observe("event", (entry) => {
    const timing = entry as PerformanceEntry & {
      interactionId?: number;
      target?: Element;
    };

    if (!timing.interactionId) {
      return;
    }

    const previous = interactionDurations.get(timing.interactionId) ?? 0;

    if (entry.duration > previous) {
      interactionDurations.set(timing.interactionId, entry.duration);
      interactionTargets.set(
        timing.interactionId,
        describeElement(timing.target ?? null) ?? "unknown"
      );
    }
  });

  const flush = (): void => {
    const { fcp, ttfb } = readNavigationTiming();

    state.fcp = fcp;
    state.ttfb = ttfb;

    let worstInteraction = 0;
    let worstId: number | null = null;

    for (const [id, duration] of interactionDurations.entries()) {
      if (duration > worstInteraction) {
        worstInteraction = duration;
        worstId = id;
      }
    }

    state.inp = Math.round(worstInteraction);
    state.inpTarget =
      worstId === null ? null : (interactionTargets.get(worstId) ?? null);
    state.tbt = Math.round(state.tbt);
    send(state);
  };

  window.addEventListener(
    "visibilitychange",
    () => {
      if (document.visibilityState === "hidden") {
        flush();
      }
    },
    { once: true }
  );
  window.addEventListener("pagehide", flush, { once: true });
};

export default initWebVitals;
