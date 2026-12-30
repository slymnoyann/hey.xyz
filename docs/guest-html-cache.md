# Guest HTML cache

How a signed-out visitor gets the first HTML, and what Cloudflare may keep.

## At the origin

- The page around the feed is stored for 10 minutes (`home.php`, SQLite).
- The visible layer (`#_hey_sv`) is fresh for 2 minutes. After that the old copy
  still goes out, for up to 10 more minutes, and a new one is drawn after the
  response (`heySvRefreshLayer`). Posts are excluded: a deleted post must leave
  with the short lifetime.
- The home layer is always sent with the exact feed it was drawn from
  (`heySvPinHomeFeed`), otherwise the page jumps when React takes over.
- A response that may be shared carries no nonce. Each inline script is allowed
  by the hash of its own text (`buildSharedHtmlCsp`). Private responses keep the
  per-request nonce.

## At Cloudflare

Cloudflare does not cache HTML unless a Cache Rule says so, and its key is the URL
alone. This HTML also depends on device and language, so one variant is offered:
the guest home, on a phone, in English. `heyOgEdgeCacheControl` answers
`no-store` in `Cloudflare-CDN-Cache-Control` for every other request.

Caching → Cache Rules → Create rule:

- Name: `Guest home, phone, English`
- Expression:

```
(http.host eq "hey.xyz"
 and http.request.method eq "GET"
 and http.request.uri eq "/"
 and http.user_agent contains "Mobi"
 and not http.user_agent contains "iPad"
 and not http.user_agent contains "Tablet"
 and not http.user_agent contains "Kindle"
 and not http.user_agent contains "Silk"
 and not http.cookie contains "hey_"
 and any(starts_with(http.request.headers["accept-language"][*], "en"))
 and any(http.request.headers["accept"][*] contains "text/html")
 and not any(http.request.headers["accept"][*] contains "markdown"))
```

- Cache eligibility: Eligible for cache
- Edge TTL: Use cache-control header if present, bypass cache if not
- Browser TTL: Respect origin TTL

Purge `https://hey.xyz/` after every upload: the HTML names hashed asset files.

Check: the second request must say `cf-cache-status: HIT`, the last one must not.

```
curl -sI -A "Mozilla/5.0 (iPhone) Mobile" -H "Accept: text/html" -H "Accept-Language: en-US" https://hey.xyz/
curl -sI -A "Mozilla/5.0 (Macintosh)" -H "Accept: text/html" -H "Accept-Language: en-US" https://hey.xyz/
```
