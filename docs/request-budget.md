# Request budget

What a page may ask for, and who answers.

- **The same for everyone:** `/shared-lists.json` (`public/shared-lists.php`). Premium members, excluded accounts and the all-time view totals, read from Postgres once every five minutes for the whole site. A new list of this kind goes in this file, not in a new request. Without PHP (local dev) the browser reads the tables itself.
- **Premium badges:** the shared list. The contract is read only for the viewer's own plan and on payment screens (`usePremiumTier`, `onChain`).
- **Post earnings:** `get_post_author_earnings`. The chain answers for ten minutes after a payment in the same tab, because the event sync runs every five.
- **What belongs to the posts of a feed page:** one `get_post_extras` call for stored translations and view counts. Link previews stay separate on purpose: Cloudflare serves each one from its cache.
- **What the server-drawn pages show:** views per post, earnings per author and the languages of a text come from a copy on the web server (`public/og/supabaseCopy.inc.php`), refreshed by one round of about five requests every ten minutes for the whole site. Bots open 150,000 pages a day, nearly all different: a request per page from PHP is the most expensive thing one can add.
- **Translations:** memory, then the browser's stored copy, then `get_post_extras`, and only what is left goes to the `translate` function, the misses of neighbouring lookups in one call. The function asks the database once (`begin_translation_request`). Crawlers never ask.
- **View recording:** at most one call every 20 seconds, or one per 30 posts, and one when the page is left.
- **Other accounts of a wallet:** `/lens-identities.php`, asked of web3.bio once a week per wallet for everybody.
- **Balances:** polled only while the viewer is short of funds. Daily HP: only for three minutes after an action, otherwise at most every ten minutes.
- **Endless scroll:** the next page loads when the end marker is on the page and near the viewport, never from a remembered state. `e2e/prodSmoke.spec.ts` checks that an idle feed makes no requests.

Every reader falls back to its older source when a function or file is missing, so the code may go live before the migrations.
