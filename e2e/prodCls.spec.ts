import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, type Page, test } from "@playwright/test";

/**
 * Layout stability of the built bundle, measured with the same protocol as
 * `script/measurePerfBaseline.mjs`.
 *
 * That sameness is the whole point: budgets come from `tmp/perf-baseline.json`
 * as `median + 3 x MAD`, so a different viewport, DPR, or throttling profile
 * would compare two different measurements and the number would be meaningless.
 * The script's profile is therefore reproduced here exactly — 390x844 at DPR 2,
 * 4x CPU, Slow 4G, pinned locale/timezone — rather than inherited from the
 * config's desktop defaults.
 *
 * Scope: this runs against `vite preview`. The production origin additionally
 * swaps prerendered markup for the app, which is where its larger CLS comes
 * from; that is tracked by `pnpm perf:baseline -- --target https://hey.xyz`,
 * because a gate that depends on a CDN and a live feed would be flaky.
 */

/** Mirrors PROFILE in script/measurePerfBaseline.mjs. */
const PROFILE = {
  cpuThrottleRate: 4,
  downloadThroughputBps: Math.round((1.6 * 1024 * 1024) / 8),
  latencyMs: 150,
  locale: "tr-TR",
  uploadThroughputBps: Math.round((750 * 1024) / 8),
  viewport: { height: 844, width: 390 }
};

const BUDGET_PATH = resolve(import.meta.dirname, "fixtures", "perfBudget.json");

/** Three runs, median: drops one cold-cache outlier without a long gate. */
const SAMPLES = Number(process.env.HEY_CLS_SAMPLES ?? 3);
/**
 * How long each run watches the page before reading CLS.
 *
 * Long enough that every layout change under this profile lands inside the same
 * window on every run; shorter windows made the gate flip on unchanged code.
 */
const MEASURE_WINDOW_MS = 15_000;
/**
 * `HEY_CLS_SAMPLES=6 HEY_CLS_WRITE_BUDGET=1 pnpm test:smoke -g layout-shift`
 * records the median of its own runs as the new budget. Used when the protocol
 * or the app's baseline genuinely moves; never to make a red run pass.
 */
const WRITE_BUDGET = process.env.HEY_CLS_WRITE_BUDGET === "1";
/** Floor, so a perfectly clean baseline still guards against any shift at all. */
const MIN_THRESHOLD = 0.01;

interface BudgetFile {
  routes: Record<string, { cls: number }>;
}

const median = (values: number[]) => {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);

  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle];
};

/**
 * Budgets live in `e2e/fixtures/perfBudget.json`, recorded with this exact
 * protocol. `tmp/perf-baseline.json` is deliberately not read here: that file is
 * produced by a different runner and, when both were compared directly, the two
 * disagreed by two orders of magnitude — a threshold from one cannot police the
 * other.
 */
const readThreshold = (routeKey: string): number | null => {
  let budget: BudgetFile;

  try {
    budget = JSON.parse(readFileSync(BUDGET_PATH, "utf8")) as BudgetFile;
  } catch {
    return null;
  }

  const value = budget.routes[routeKey]?.cls;

  return typeof value === "number" ? Math.max(MIN_THRESHOLD, value) : null;
};

const installClsProbe = async (page: Page) => {
  await page.addInitScript(() => {
    const store = window as unknown as { __clsProbe: number };

    store.__clsProbe = 0;

    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        const shift = entry as PerformanceEntry & {
          hadRecentInput?: boolean;
          value?: number;
        };

        if (!shift.hadRecentInput) {
          store.__clsProbe += shift.value ?? 0;
        }
      }
    }).observe({ buffered: true, type: "layout-shift" });
  });
};

const measureCls = async (page: Page, path: string): Promise<number> => {
  await page.goto(path, { timeout: 90_000, waitUntil: "load" });

  /**
   * Fixed window instead of "feed appeared, then settle".
   *
   * The conditional window made the number itself depend on network timing: a run
   * whose rows arrived late captured a different slice of the same page and
   * reported 0.09 where another reported 0.30, so the gate flipped between pass
   * and fail on an unchanged bundle. A fixed 15s covers the whole settling period
   * under this profile and makes the measurement comparable between runs.
   */
  await page.waitForTimeout(MEASURE_WINDOW_MS);

  return page.evaluate(() => {
    const store = window as unknown as { __clsProbe?: number };

    return typeof store.__clsProbe === "number" ? store.__clsProbe : 0;
  });
};

const ROUTES = [
  { key: "home", path: "/" },
  { key: "profile", path: "/u/hey" }
];

for (const route of ROUTES) {
  test(`${route.path} stays inside its baseline layout-shift budget`, async ({
    browser
  }) => {
    const threshold = readThreshold(route.key);

    test.skip(
      threshold === null,
      `No baseline for "${route.key}": run \`pnpm perf:baseline\` first.`
    );

    const samples: number[] = [];

    for (let index = 0; index < SAMPLES; index++) {
      const context = await browser.newContext({
        colorScheme: "light",
        deviceScaleFactor: 2,
        hasTouch: true,
        isMobile: true,
        locale: PROFILE.locale,
        reducedMotion: "reduce",
        serviceWorkers: "block",
        timezoneId: "Europe/Istanbul",
        viewport: PROFILE.viewport
      });

      const page = await context.newPage();
      const client = await context.newCDPSession(page);

      await client.send("Emulation.setCPUThrottlingRate", {
        rate: PROFILE.cpuThrottleRate
      });
      await client.send("Network.emulateNetworkConditions", {
        connectionType: "cellular4g",
        downloadThroughput: PROFILE.downloadThroughputBps,
        latency: PROFILE.latencyMs,
        offline: false,
        uploadThroughput: PROFILE.uploadThroughputBps
      });
      // Cold every time: a warm cache would skip the work that shifts layout.
      await client.send("Network.setCacheDisabled", { cacheDisabled: true });

      await installClsProbe(page);

      try {
        samples.push(await measureCls(page, route.path));
      } finally {
        // Detach first: a live CDP session keeps the browser connection open,
        // which makes the worker hang at teardown instead of exiting.
        await client.detach().catch(() => undefined);
        await context.close();
      }
    }

    expect(samples.length).toBe(SAMPLES);

    const measured = median(samples);

    if (WRITE_BUDGET) {
      /**
       * Regeneration path: the recorded budget is the median of this run plus
       * three MADs of the same run, so the stored number carries the spread that
       * was actually observed rather than a single lucky sample.
       */
      const center = median(samples);
      const deviation = median(
        samples.map((value) => Math.abs(value - center))
      );
      const next = Math.ceil((center + 3 * deviation) * 1000) / 1000;
      const file = JSON.parse(
        readFileSync(BUDGET_PATH, "utf8")
      ) as BudgetFile & {
        _provenance?: unknown;
      };

      file.routes[route.key] = { cls: next, samples } as never;
      writeFileSync(BUDGET_PATH, `${JSON.stringify(file, null, 2)}\n`);

      test.info().annotations.push({
        description: `wrote budget ${next} for ${route.key}`,
        type: "budget"
      });

      return;
    }

    expect(
      measured,
      `median CLS ${measured.toFixed(3)} over ${JSON.stringify(samples)} exceeds baseline budget ${threshold}`
    ).toBeLessThanOrEqual(threshold as number);
  });
}
