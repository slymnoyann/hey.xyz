import { defineConfig, devices } from "@playwright/test";

/**
 * Production-bundle smoke gate.
 *
 * `playwright.config.ts` drives `vite dev`, which serves hundreds of untransformed
 * modules: it proves the source compiles, not that the shipped bundle boots. Every
 * regression this gate exists for — a chunk evaluated in the wrong order, a lazy
 * route whose import fails, a preload that no longer matches its request — only
 * appears in built output, so this config runs `vite preview` against `dist/`.
 *
 * Separate file, separate port, on purpose: adding `dist` to the visual config
 * would make pixel snapshots depend on whatever the last build produced.
 *
 * Run `pnpm build` first — the config fails fast instead of silently testing a
 * stale bundle.
 */
const port = 4788;

export default defineConfig({
  expect: { timeout: 15_000 },
  fullyParallel: false,
  projects: [
    {
      name: "prod-chromium",
      use: {
        ...devices["Desktop Chrome"],
        /**
         * CI installs Playwright's own Chromium; a machine that only has Chrome
         * (or a sandbox that blocks the browser download) can opt in with
         * `HEY_PLAYWRIGHT_CHANNEL=chrome`. Leaving it unset keeps the default so
         * the gate does not depend on a user-installed browser.
         */
        channel: process.env.HEY_PLAYWRIGHT_CHANNEL || undefined
      }
    }
  ],
  reporter: "list",
  /**
   * Live API: a cold start can legitimately fail to render a feed. Two retries
   * keep the "page boots at all" signal honest without turning a CDN hiccup into
   * a red build.
   */
  retries: 2,
  testDir: "./e2e",
  testMatch: /prod.*\.spec\.ts$/,
  timeout: 120_000,
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    /**
     * Pin everything that can move layout between runs. A locale switch changes
     * copy length and a stable timezone keeps "joined July 2024" from changing
     * width mid-run; `reducedMotion` is set per context in the spec because the
     * config type does not expose it.
     */
    colorScheme: "light",
    locale: "tr-TR",
    screenshot: "only-on-failure",
    serviceWorkers: "block",
    timezoneId: "Europe/Istanbul",
    trace: "retain-on-failure",
    viewport: { height: 844, width: 390 }
  },
  webServer: {
    command: `pnpm exec vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    url: `http://127.0.0.1:${port}`
  }
});
