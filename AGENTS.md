# Hey Web

Single-package Vite + React 19 app at repo root (`src/`, `@/` → `src/`) with Apache/PHP OG routes in `public/og/`. Not an `apps/web` monorepo.

## Verification
- `node script/check-design-standard.mjs && node script/check-repo-invariants.mjs`
- `./node_modules/.bin/biome check <files>`, `./node_modules/.bin/tsc --noEmit`, `./node_modules/.bin/vitest run <tests>`
- Bundle budgets (after build): `pnpm check:perf-budgets`

## Core Judgment Rules
- UI & surface judgment: [docs/design-judgment.md](docs/design-judgment.md)
- Keep WalletConnect, `viem`, composer, and media players off cold `modulePreload`.
- Paint `Post.stats` aggregates + local optimistic shadow (never client list recounts); optimistic failures must roll back and fire the same error handler.
- Use `src/helpers/ssr/*` recorders (`readServerMediaQuery`, `readOriginForRender`, `readStorageForRender`, `registerServerRenderReset`) instead of raw browser globals during render.
