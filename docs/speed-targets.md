# Speed targets

Three numbers, measured on real visits. 75 of 100 page views should be at or under each target.

| Number | What it measures | Target |
| --- | --- | --- |
| `lcp` | The largest picture or text of the first screen is painted | 2.5 s |
| `takeover` | React's page has replaced the server's page (`hey-takeover` mark) | 4 s |
| `tap` | The slowest response to a tap or key press | 200 ms |

## How a view is recorded

- The recorder is inline in `index.html`, so it runs before any app file. It sends one small message to `/vitals` when the page is first hidden.
- A visitor who leaves before the takeover is still counted, with `takeover: 0`. The report ranks such a view as slower than every measured one, so people who give up cannot make the number look better.
- `public/og/vitals.inc.php` keeps counters only: day, page type (`home`, `post`, `profile`, `other`), device type (`phone`, `computer`) and time bucket. No visitor, address or path is stored. Days older than 60 are deleted.
- The sender's address is hashed into the key of a one-minute counter that stops floods. It is not stored with the numbers.

## Reading the report

Open `https://hey.xyz/vitals`. It covers the last 28 days.

- `p75` is the number to compare with the target, in milliseconds. For `takeover`, `null` means more than a quarter of the visitors left before it happened.
- `ok` says whether the target is met.
- `leftBeforePercent` is the share of views that ended before the takeover.
- A page and device pair appears only after 50 views.

## Before a change to the first screen

Lab numbers explain a change; the report decides whether it helped. The local PHP server speaks HTTP/1.1 with six connections, so it exaggerates competition between files.

- Look at the screen, not only at LCP. Chrome counts a picture that something else covers: the ready server page lay behind the splash for up to six seconds, and the report called it fast. Film the load on a throttled phone.
- The server page has two kinds of copy. One that looks like the app (home, post, profile, community, topic) goes above the splash as soon as it is drawn. Text for search engines (`data-sv-covered`) stays behind the splash and leaves with it.
- Members get no server page. Check a change with `?sv=0` too: they see the splash, then React.
- Keep the takeover waiting for as little as possible. `waitForServerViewRoute.ts` starts the landing page's code next to the shell and lists what the first render waits for. `prefetchLandingQueries.ts` and `routeDataPrefetch.ts` start its first requests.
- Fetch no other page's files before the shell. `routePreloadPlugin.mjs` does it for home only; lists for other pages kept the splash up 0.6 to 1.9 s longer on slow 4G.
- The page's main picture goes first. On a slow line `serverViewAppFiles.js` holds the app's files and the pictures further down until it has arrived.
- A tap paints before the work it sets off: `afterNextPaint` for that work, `onPressIntent` to warm the page behind a link (dropped when the touch becomes a scroll).
- A PHP page asks its questions together. Start a request as soon as its input is known (`graphqlAhead`, `heyOgSideStart`) and read it where it is used; `httpPool.inc.php` keeps both on one connection.
- Nothing on a guest's first screen may import the wallet library. `getLazyLensPublicClient` waits until the takeover.

## What a member's visit costs

A member never gets the server's page, and comes back with an access token that
has run out: a Lens token lives ten minutes. Test with such a session, a warm
file cache and the four numbers below in mind.

- **The token is renewed before the app loads** (`helpers/earlySession.ts`), and
  behind the request while it still works. Nothing waits for it that need not.
- **The first screen's data is asked for from `src/earlyFeed/entry.ts`**, with
  the session, and handed to the app's own query by `earlyPostLink`. A page that
  asks once React has mounted adds a round trip after everything else.
- **Every query is sent whole, and the upload line is the narrow one.** Lens
  takes no stored query and no compressed body, so `compactGraphql` shortens the
  text and `queryTogether` joins many small reads (ten fields at most: Lens
  refuses more). A guest's read goes as plain text, which needs no CORS
  preflight (`lensFetch`).
- **Nothing below the fold loads with the page.** Feed rows are built three
  screens ahead; a row with requests of its own goes in `NearScreen`.

The splash leaves when the page frame is there (`data-page-shell` on
`PageLayout`). A page without the frame sits behind the logo for two seconds.
