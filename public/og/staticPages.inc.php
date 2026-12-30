<?php

declare(strict_types=1);

/**
 * Static marketing/legal pages. Titles and descriptions mirror the SPA
 * (src/i18n/locales/pages/*, metaDescriptions.ts) in the site default locale.
 *
 * `body` is crawlable HTML (paragraphs / lists) injected into the prerender shell.
 *
 * @return array<string, array{title: string, description: string, body?: list<string>}>
 */
function heyStaticMarketingPages(): array
{
    return [
        'how-it-works' => [
            'title' => 'How Hey works • Hey',
            'description' =>
                'Learn how Hey works with Lens, your wallet, on-chain posts, and social payment fees.',
            'body' => [
                '<p>Hey is a client for the Lens social graph. Your posts and follows live on public networks, not in a closed Hey database.</p>',
                '<h2>In five points</h2>',
                '<ol>',
                '<li>Hey is a Lens client: your social graph and posts live on public networks.</li>',
                '<li>You sign in with a wallet you control. Hey never holds your keys.</li>',
                '<li>Publishing and interacting can create on-chain records, so treat successful steps as permanent.</li>',
                '<li>Some flows need more than one wallet confirmation; keep this tab open and read each prompt.</li>',
                '<li>Social Payment fees in GHO are separate from gas; totals appear in your wallet before you send.</li>',
                '</ol>',
                '<p>Learn more about <a href="{site}/social-payment">Social Payment</a>, browse <a href="{site}/community">communities</a>, or open the <a href="{site}/">home feed</a>.</p>'
            ]
        ],
        'social-payment' => [
            'title' => 'Hey Social Payment',
            'description' =>
                'Hey Social Payment lets creators earn from comments, reposts, and quotes on their posts.',
            'body' => [
                '<p>Social Payment is how Hey turns engagement into author earnings. When someone comments, reposts, or quotes a post, they pay a small on-chain fee in GHO. Part of that fee can go to the original author.</p>',
                '<h2>What to expect</h2>',
                '<ul>',
                '<li>Comment, repost, and quote flows may require a Social Payment step after the publication is indexed.</li>',
                '<li>Author share goes to the post you interact with, including nested replies that still credit the thread starter.</li>',
                '<li>Publishing a new root post uses Social Payment too; today\'s schedule may send that fee to the protocol treasury.</li>',
                '<li>Gas is separate from Social Payment totals. Your wallet shows the exact amount before you confirm.</li>',
                '</ul>',
                '<p>See the <a href="{site}/leaderboard">author earnings leaderboard</a> and <a href="{site}/how-it-works">how Hey works</a>.</p>'
            ]
        ],
        'social-payment/leaderboard' => [
            'title' => 'July author earnings • Hey',
            'description' =>
                'July creator awards on Hey: leaderboard of top authors earning GHO from social payment interactions.'
        ],
        'leaderboard' => [
            'title' => 'Author earnings leaderboard • Hey',
            'description' =>
                'All-time Hey author earnings leaderboard. See top creators ranked by social payment points and HP.'
        ],
        'user-rewards' => [
            'title' => 'Hey User Rewards • Hey',
            'description' =>
                'Hey User Rewards: December 2026 and January 2027 top 10 by all HP among active Basic, Pro, and Ultra members.'
        ],
        'referral' => [
            'title' => 'Referral program • Hey',
            'description' =>
                'Earn Hey Points with the Ultra referral program. Share your link and grow the Hey decentralized social community.'
        ],
        'premium' => [
            'title' => 'Premium • Hey',
            'description' =>
                'Hey Premium yearly plans with verification badges. Support Hey on Lens with Pro and Ultra subscriptions paid in GHO.',
            'body' => [
                '<p>Hey Premium adds verification and supporter perks for creators on the Lens social network.</p>',
                '<p>Plans are paid yearly in GHO. Compare options on this page after the app loads, or read <a href="{site}/how-it-works">how Hey works</a>.</p>'
            ]
        ],
        'support' => [
            'title' => 'Support • Hey',
            'description' =>
                'Contact Hey support for help with your Lens account, wallet, posts, and using our decentralized social platform.'
        ],
        'terms' => [
            'title' => 'Terms & Conditions • Hey',
            'description' =>
                'Read the Terms & Conditions for using Hey, a decentralized social media platform on Lens.'
        ],
        'privacy' => [
            'title' => 'Privacy Policy • Hey',
            'description' =>
                'Hey Privacy Policy explains how we handle analytics, wallet interactions, and your data on our decentralized social platform.'
        ],
        'guidelines' => [
            'title' => 'Community Guidelines • Hey',
            'description' =>
                'Read Hey community guidelines on safety, spam, impersonation, and content rules for our decentralized social network.'
        ],
        'copyright' => [
            'title' => 'Copyright Policy • Hey',
            'description' =>
                'Hey copyright and DMCA policy. Learn how to report intellectual property infringement on our decentralized social platform.'
        ],
        'developer' => [
            'title' => 'Developer guide • Hey',
            'description' =>
                'Integrate Hey Social Payment in your Lens client and publish to Hey without opening the website, using the same path as the Hey News bot.',
            'body' => [
                '<p>Hey Social Payment is an on-chain GHO fee on Lens. Other clients attach the current post rule, prepay 0.09 GHO on the original post, and pay again on comments, reposts, and quotes.</p>',
                '<h2>Publish without the website</h2>',
                '<ol>',
                '<li>Authenticate to Lens GraphQL with the Hey app id (account owner or manager).</li>',
                '<li>Fund the Lens account with GHO, then call payForInteraction for action type POST.</li>',
                '<li>Upload Lens metadata to Grove and CreatePost with the Social Payment rule attached.</li>',
                '<li>Poll until the indexer returns a slug. The permalink is hey.xyz/posts/{slug}.</li>',
                '</ol>',
                '<p>The Hey News bot (@heynews) follows this path from RSS: it never opens the composer. See the <a href="{site}/developer">developer guide</a>, <a href="{site}/social-payment">Social Payment</a>, and <a href="{site}/how-it-works">how Hey works</a>.</p>'
            ]
        ],
        'embed' => [
            'title' => 'Embed posts • Hey',
            'description' =>
                'Embed public Hey posts on your website with a lightweight widget and oEmbed support.',
            'body' => [
                '<p>Embed public Hey posts on third-party sites with the Hey widget and oEmbed endpoint. Use post permalinks from hey.xyz/posts/… as the embed source.</p>'
            ]
        ],
        // The words of src/i18n/locales/pages/bot/en.ts, for a site owner without JavaScript.
        'bot' => [
            'title' => 'HeyBot • Hey',
            'description' =>
                'HeyBot reads the links people share on Hey to show a preview of the page. How to recognise, allow or block it.',
            'body' => [
                '<h2>What it does</h2>',
                '<p>When someone puts a link in a post on Hey, HeyBot opens that page and takes four things from it: the title, the description, the name of the site and the address of its picture. Hey shows them as a card under the post, and the card leads to your page.</p>',
                '<p>Hey runs HeyBot on its own server. It opens the addresses people put in posts and does not follow the links it finds on a page. Where a site offers an oEmbed address, it asks that too. Its requests say nothing about who shared or reads the post.</p>',
                '<h2>How often it comes</h2>',
                '<ul>',
                '<li>Hey keeps a card for a day. However many people see the post, that is about one visit a day for each link.</li>',
                '<li>If a page could not be read, HeyBot tries again after a few minutes, and only when someone looks at the post.</li>',
                '<li>It reads your robots.txt about once a day. If the file asks for a pause (Crawl-delay), HeyBot keeps it.</li>',
                '</ul>',
                '<h2>What it does not do</h2>',
                '<ul>',
                '<li>It does not build a search index, and it does not collect text to train AI models.</li>',
                '<li>It does not run scripts, fill in forms or sign in.</li>',
                '<li>It does not pose as a browser or a person, and it does not solve bot checks. If a page turns it away, it only looks for that page in what the site publishes for programs: its feed (/feed/ or /rss) and its WordPress oEmbed address.</li>',
                '</ul>',
                '<h2>How to keep it out or let it in</h2>',
                '<p>HeyBot reads your robots.txt before it opens a page. It follows the group named HeyBot. If there is none, it follows the group for everyone (*). A change takes up to a day to reach it.</p>',
                '<p>To keep it out:</p>',
                '<pre>User-agent: HeyBot' . "\n" . 'Disallow: /</pre>',
                '<p>To let it in on a site that is closed to other robots:</p>',
                '<pre>User-agent: HeyBot' . "\n" . 'Allow: /</pre>',
                '<p>If a firewall stops HeyBot although your robots.txt lets it in, allow its name or, safer, its signature.</p>',
                '<p>A link to a closed page still works on Hey. It just has no preview.</p>',
                '<h2>How to recognise it</h2>',
                '<p>Every request for a page carries this name:</p>',
                '<pre>Mozilla/5.0 (compatible; HeyBot/1.0; +https://hey.xyz/bot)</pre>',
                '<p>Anyone can copy a name, so HeyBot has a key to sign with. It uses Web Bot Auth: HTTP Message Signatures (RFC 9421) and Ed25519. The public key is here:</p>',
                '<p><a href="{site}/.well-known/http-message-signatures-directory">{site}/.well-known/http-message-signatures-directory</a></p>',
                '<p>Every request for a page is signed once Cloudflare has confirmed the key. Please do not go by an IP address. Our addresses can change.</p>',
                '<h2>Public APIs</h2>',
                '<p>Some services publish the same details through a public API. For links to X, npm and CoinGecko, and for stock logos from Coinbase, Hey calls that API instead of opening a page. Those calls follow the terms of each API, not robots.txt, and carry this name:</p>',
                '<pre>Hey/1.0 (+https://hey.xyz/bot)</pre>',
                '<h2>Questions</h2>',
                '<p>Write to <a href="mailto:support@hey.xyz">support@hey.xyz</a>. If HeyBot causes trouble on your site, tell us the address and the time, and we will look into it.</p>'
            ]
        ]
    ];
}

/**
 * Routes allowed to skip React entirely.
 *
 * Only pages whose body is plain generated copy belong here. Interactive app
 * routes (premium, embed, developer, how-it-works, social-payment) and pages
 * with live data must boot the SPA; the no-JS document would drop their tools
 * and show cached English copy to non-English visitors.
 *
 * @return list<string>
 */
function heyStandaloneStaticPaths(): array
{
    return ['copyright', 'guidelines', 'privacy', 'terms'];
}

/**
 * Eyebrow label for the page's Open Graph card.
 */
function heyStaticPageCardKicker(string $path): string
{
    $kickers = [
        'bot' => 'Developers',
        'copyright' => 'Copyright',
        'developer' => 'Developers',
        'embed' => 'Embed',
        'guidelines' => 'Community',
        'how-it-works' => 'Guide',
        'leaderboard' => 'Leaderboard',
        'premium' => 'Premium',
        'privacy' => 'Privacy',
        'referral' => 'Referral',
        'social-payment' => 'Social payment',
        'social-payment/leaderboard' => 'Leaderboard',
        'support' => 'Support',
        'terms' => 'Terms',
        'user-rewards' => 'Rewards'
    ];

    return $kickers[$path] ?? 'Hey';
}

/**
 * Card titles drop the "• Hey" site suffix the HTML title keeps.
 */
function heyStaticPageCardTitle(string $title): string
{
    $stripped = preg_replace('/\s*[•·|]\s*Hey$/u', '', $title) ?? $title;

    return trim($stripped) !== '' ? trim($stripped) : $title;
}

function buildStaticMarketingPageHtml(string $path, string $siteUrl): ?string
{
    $pages = heyStaticMarketingPages();
    if (!isset($pages[$path])) {
        return null;
    }

    $page = $pages[$path];
    $canonicalUrl = $siteUrl . '/' . $path;
    $staticModTime = (int) (@filemtime(__DIR__ . '/static-pages.json') ?: @filemtime(__FILE__) ?: time());
    $dateModified = gmdate('Y-m-d\TH:i:s\Z', $staticModTime);
    $jsonLd = [
        '@context' => 'https://schema.org',
        '@type' => 'WebPage',
        'dateModified' => $dateModified,
        'description' => $page['description'],
        'isPartOf' => ['@id' => $siteUrl . '/#website'],
        'name' => $page['title'],
        'publisher' => [
            '@type' => 'Organization',
            'name' => 'Hey',
            'url' => $siteUrl
        ],
        'url' => $canonicalUrl
    ];

    $pageTitle = preg_replace('/\s*•\s*Hey$/', '', $page['title']) ?: $page['title'];
    $bodyParts = ['<h1>' . escapeHtml((string) $pageTitle) . '</h1>'];
    $bodyParts[] = '<p>' . escapeHtml($page['description']) . '</p>';
    $bodyParts[] = '<dl><dt>Source</dt><dd>Hey (' . escapeHtml($canonicalUrl) . ')</dd>'
        . '<dt>Updated</dt><dd><time datetime="' . escapeHtml($dateModified) . '">' . escapeHtml(substr($dateModified, 0, 10)) . '</time></dd></dl>';

    if (isset($page['body']) && is_array($page['body'])) {
        foreach ($page['body'] as $chunk) {
            $bodyParts[] = str_replace('{site}', escapeHtml($siteUrl), (string) $chunk);
        }
    }

    $bodyParts[] = '<nav aria-label="Hey"><a href="' . escapeHtml($siteUrl) . '">Hey</a>'
        . ' · <a href="' . escapeHtml($siteUrl . '/community') . '">Communities</a>'
        . ' · <a href="' . escapeHtml($siteUrl . '/how-it-works') . '">How it works</a></nav>';

    require_once __DIR__ . '/stableOgCards.inc.php';
    $cardImage = heyStableOgCardUrl($path, $siteUrl);

    return buildOgHtml(
        $canonicalUrl,
        $page['title'],
        $page['description'],
        $cardImage,
        'website',
        $jsonLd,
        false,
        heyOgCardImageMeta($cardImage, (string) $pageTitle),
        null,
        null,
        null,
        null,
        null,
        wrapHeyPrerenderArticle(implode('', $bodyParts), 'hey-pr--simple')
    );
}

/**
 * Static-page locale: cookie first, then Accept-Language, then English.
 *
 * @return string one of the supported locale codes
 */
function heyStaticPageLocale(): string
{
    static $supported = ['de', 'en', 'es', 'fr', 'id', 'ja', 'ms', 'ru', 'ta', 'tr', 'uk', 'vi', 'zh'];

    $cookie = $_COOKIE['hey_locale'] ?? null;
    if (is_string($cookie) && $cookie !== '') {
        $primary = strtolower(explode('_', explode('-', $cookie)[0])[0]);
        if (in_array($primary, $supported, true)) {
            return $primary;
        }
    }

    $accept = $_SERVER['HTTP_ACCEPT_LANGUAGE'] ?? '';
    if (is_string($accept) && $accept !== '') {
        foreach (explode(',', $accept) as $candidate) {
            $tag = strtolower(trim(explode(';', $candidate)[0]));
            $primary = explode('-', $tag)[0];
            if (in_array($primary, $supported, true)) {
                return $primary;
            }
        }
    }

    return 'en';
}

/**
 * Content generated from the TS locale modules by
 * script/generateStaticPages.mjs. Null when the artifact is absent.
 */
function loadStaticPageContent(): ?array
{
    static $loaded = false;
    static $data = null;

    if ($loaded) {
        return $data;
    }

    $loaded = true;
    $candidates = [
        __DIR__ . '/../../dist/og/static-pages.json',
        __DIR__ . '/static-pages.json'
    ];

    foreach ($candidates as $candidate) {
        if (!is_readable($candidate)) {
            continue;
        }

        $decoded = json_decode((string) file_get_contents($candidate), true);

        if (is_array($decoded)) {
            $data = $decoded;
            return $data;
        }
    }

    return null;
}

/**
 * Opt-in. The standalone document has no app around it — no navigation, no
 * sign-in, none of the site's styles — so a reader who opened /guidelines (or
 * /terms, /privacy, /copyright) from a link landed on what looked like a bare
 * HTML file, while the same page opened from inside the app was the real one.
 * By default these routes get the SPA shell like every other page; it still
 * carries the copy for crawlers and for React's first commit
 * (see legalPage.inc.php). `HEY_STATIC_PAGES=true` brings the document back.
 */
function heyStandaloneStaticPagesEnabled(): bool
{
    $flag = getenv('HEY_STATIC_PAGES');

    return $flag !== false && strtolower(trim((string) $flag)) === 'true';
}

/**
 * Fully static document for legal pages: real markup and no SPA script.
 * Direct visits paint immediately instead of booting React and loading a
 * route chunk.
 *
 * Returns null for interactive routes and for pages without generated copy,
 * so callers fall back to the SPA shell with OG meta.
 */
function buildStandaloneStaticPageHtml(string $path, string $siteUrl, ?string $locale = null): ?string
{
    if (!heyStandaloneStaticPagesEnabled()) {
        return null;
    }

    // Everything else keeps the SPA shell so the route can actually work.
    if (!in_array($path, heyStandaloneStaticPaths(), true)) {
        return null;
    }

    $pages = heyStaticMarketingPages();

    if (!isset($pages[$path])) {
        return null;
    }

    $page = $pages[$path];
    $tl = function_exists('heyOgRequestedTlLocale') ? heyOgRequestedTlLocale() : null;
    $locale = $locale ?? $tl ?? heyStaticPageLocale();
    $generated = loadStaticPageContent();
    $entry = is_array($generated) && is_array($generated[$locale][$path] ?? null)
        ? $generated[$locale][$path]
        : null;
    $bodyHtml = $entry['html'] ?? null;

    // Without generated copy the whole document would be incomplete; let the
    // SPA shell render the page instead of shipping a stub.
    if (!is_string($bodyHtml) || $bodyHtml === '') {
        return null;
    }

    $resolvedTitle = is_string($entry['title'] ?? null) ? trim((string) $entry['title']) : '';
    $resolvedTitle = $resolvedTitle !== '' ? $resolvedTitle : (string) $page['title'];

    if (!str_contains($resolvedTitle, 'Hey')) {
        $resolvedTitle .= ' • Hey';
    }

    $resolvedDescription = is_string($entry['description'] ?? null)
        ? trim((string) $entry['description'])
        : '';
    $resolvedDescription = $resolvedDescription !== ''
        ? $resolvedDescription
        : (string) $page['description'];

    $safeTitle = escapeHtml($resolvedTitle);
    $safeDescription = escapeHtml($resolvedDescription);
    $baseUrl = $siteUrl . '/' . $path;
    $canonicalUrl = ($tl !== null && $tl !== 'en') ? $baseUrl . '?tl=' . $tl : $baseUrl;
    $safeUrl = escapeHtml($canonicalUrl);
    $safeLang = escapeHtml($locale);
    $hreflangBlock = '';
    if (function_exists('heyOgHreflangLinks') && defined('HEY_OG_SUPPORTED_LOCALES')) {
        foreach (heyOgHreflangLinks($baseUrl, HEY_OG_SUPPORTED_LOCALES) as $link) {
            $parts = explode('|', $link, 2);
            if (count($parts) === 2 && str_starts_with($parts[0], 'hreflang:')) {
                $hreflangBlock .= "\n    <link rel=\"alternate\" hreflang=\""
                    . escapeHtml(substr($parts[0], 9)) . '" href="' . escapeHtml($parts[1]) . '" />';
            }
        }
    }
    // The shell stylesheet is Tailwind plus app chrome; this document uses only
    // the inline rules below. Linking it cost a render-blocking 30 KB gzip
    // request for zero painted benefit.
    $markdownUrl = escapeHtml(markdownAbsoluteUrlFromCanonical($canonicalUrl));
    $llmsUrl = escapeHtml(rtrim($siteUrl, '/') . '/llms.txt');
    $cardTitle = heyStaticPageCardTitle($resolvedTitle);
    $cardTitleFallback = heyStaticPageCardTitle((string) $page['title']);
    require_once __DIR__ . '/stableOgCards.inc.php';
    // One file per page. Locale changes the document, not the share image.
    $cardImage = heyStableOgCardUrl($path, $siteUrl);
    $safeImage = escapeHtml($cardImage);
    $cardTitleAlt = heyOgCardText($cardTitle, 120);
    $safeImageAlt = escapeHtml($cardTitleAlt !== '' ? $cardTitleAlt : heyOgCardText($cardTitleFallback, 120));

    $staticModTime = (int) (@filemtime(__DIR__ . '/static-pages.json') ?: @filemtime(__FILE__) ?: time());
    $dateModified = gmdate('Y-m-d\TH:i:s\Z', $staticModTime);
    $jsonLd = [
        '@context' => 'https://schema.org',
        '@type' => 'WebPage',
        'dateModified' => $dateModified,
        'description' => $resolvedDescription,
        'inLanguage' => $locale,
        'isPartOf' => ['@id' => $siteUrl . '/#website'],
        'name' => $resolvedTitle,
        'publisher' => [
            '@type' => 'Organization',
            'name' => 'Hey',
            'url' => $siteUrl
        ],
        'url' => $canonicalUrl
    ];
    $jsonLdTag = buildHtmlScriptTag(
        encodeJsonForHtml($jsonLd),
        ['type' => 'application/ld+json']
    );

    $navLabels = is_array($entry['nav'] ?? null) ? $entry['nav'] : [];
    $homeLabel = escapeHtml((string) ($navLabels['home'] ?? 'Home'));
    $communitiesLabel = escapeHtml((string) ($navLabels['communities'] ?? 'Communities'));
    $howLabel = escapeHtml((string) ($navLabels['howItWorks'] ?? 'How it works'));
    $homeHref = escapeHtml($siteUrl);
    $communitiesHref = escapeHtml($siteUrl . '/community');
    $howHref = escapeHtml($siteUrl . '/how-it-works');

    return <<<HTML
<!doctype html>
<html lang="{$safeLang}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{$safeTitle}</title>
    <meta name="description" content="{$safeDescription}" />
    <meta name="robots" content="index,follow,max-image-preview:large,max-video-preview:-1,max-snippet:-1" />
    <link rel="canonical" href="{$safeUrl}" />{$hreflangBlock}
    <link rel="alternate" type="text/markdown" href="{$markdownUrl}" />
    <link rel="describedby" href="{$llmsUrl}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="{$safeUrl}" />
    <meta property="og:title" content="{$safeTitle}" />
    <meta property="og:description" content="{$safeDescription}" />
    <meta property="og:image" content="{$safeImage}" />
    <meta property="og:image:secure_url" content="{$safeImage}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="{$safeImageAlt}" />
    <meta property="og:site_name" content="Hey" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="{$safeTitle}" />
    <meta name="twitter:description" content="{$safeDescription}" />
    <meta name="twitter:image" content="{$safeImage}" />
    <meta name="twitter:image:alt" content="{$safeImageAlt}" />
    {$jsonLdTag}
    <style>
      html,body{margin:0;padding:0;background:#fff}
      .hey-static-page{max-width:44rem;margin:0 auto;padding:2.5rem 1.25rem 4rem;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;line-height:1.65;color:#111}
      .hey-static-page h1{font-size:1.75rem;line-height:1.25;margin:0 0 .35rem}
      .hey-static-page h2{font-size:1.125rem;margin:2rem 0 .6rem}
      .hey-static-page p,.hey-static-page li{font-size:.975rem}
      .hey-static-page ul{padding-left:1.15rem}
      .hey-static-updated{color:#6b7280;font-size:.8rem;margin:0 0 1.5rem}
      .hey-static-nav{display:flex;flex-wrap:wrap;gap:1rem;margin-top:3rem;padding-top:1.25rem;border-top:1px solid #e5e7eb;font-size:.875rem}
      .hey-static-nav a{color:#e11d48;text-decoration:none}
    </style>
  </head>
  <body>
    <main class="hey-static-page" id="_hey_">
      <article>
        {$bodyHtml}
      </article>
      <nav class="hey-static-nav" aria-label="Hey">
        <a href="{$homeHref}">{$homeLabel}</a>
        <a href="{$communitiesHref}">{$communitiesLabel}</a>
        <a href="{$howHref}">{$howLabel}</a>
      </nav>
    </main>
  </body>
</html>
HTML;
}
