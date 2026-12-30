# Hey

Hey is a decentralized and permissionless social media app built with Lens Protocol. The app runs at [hey.xyz](https://hey.xyz).

## Open source

Hey is open source and stays open source.

Day-to-day development happens in a private repository. This repository is updated from it periodically: each update is a single commit that brings the code here in line with a version that is live on hey.xyz. Between two updates, the live site can be ahead of this code.

**Current version:** the release of 27 December 2026.

### What is not included

The code is here; the data of the running service is not.

- **Database migrations and contents.** The Edge Functions in `supabase/functions` expect tables that are not described here, so features that depend on them (leaderboards, Hey points, view counts, stored translations) need a database of your own.
- **Lists of accounts and communities** used for moderation and for readable community URLs. Their files hold a placeholder or are empty.
- **Keys and service addresses.** Supabase, Firebase, analytics, chat and IndexNow settings are placeholders.
- **The Sofia Pro font**, which is licensed. Without it the app uses its fallback fonts.
- **Recorded API responses and visual test baselines**, which contained real profiles and posts. Names and wallet addresses of people in the tests are invented.

## Tech stack

- TypeScript, React 19 and Vite
- Tailwind CSS
- GraphQL with Apollo Client, on the Lens API
- wagmi and viem
- PHP for link previews, SEO pages and server-drawn views (`public/og`)
- Supabase Edge Functions (Deno)
- Vitest, Playwright and Biome

## Getting started

You need [Node.js](https://nodejs.org/) 22 or later and [pnpm](https://pnpm.io/) 10. PHP 8 with [Composer](https://getcomposer.org/) is only needed for the PHP routes and their tests.

```bash
git clone https://github.com/slymnoyann/hey.xyz.git
cd hey.xyz
cp .env.example .env
pnpm install
pnpm dev
```

The app opens at `http://localhost:4783`. Reading the feed, profiles and communities works without any keys. To use the features backed by Supabase or Firebase, fill in your own values in `.env`; web push also needs them in `public/firebase-messaging-sw.js`.

Never commit private keys, API secrets or database credentials.

## Build

```bash
pnpm exec vite build
```

This builds the app itself. `pnpm build` is the full production build of hey.xyz: it also walks the live Lens API for sitemaps and community URLs and captures server-drawn pages, so it takes much longer.

## Checks

Some tests start PHP, so run `composer install` once before `pnpm test`.

```bash
pnpm biome:check
pnpm check:design
pnpm check:invariants
pnpm typecheck
pnpm test
```

## Project structure

```text
src/                  The web app
public/               Static files and the Apache/PHP routes
public/og/            Link previews, SEO pages and server-drawn views
server/               Vite plugins and local API handlers
script/               Build, sitemap, i18n and check scripts
supabase/functions/   Edge Functions
e2e/                  Playwright tests
docs/                 Design, performance and caching notes
```

## Contributing

Issues and pull requests are welcome. Because this repository is updated from a private one, an accepted change is applied there first and appears here with a later update.

## License

GNU General Public License v3.0. See [LICENSE](./LICENSE).
