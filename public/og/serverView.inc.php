<?php

declare(strict_types=1);

/**
 * Server view: the profile or post page drawn in PHP, visible to everyone.
 *
 * The app is a client-rendered React SPA and this host runs no Node, so the
 * server cannot render the React tree. Until now the PHP route only emitted a
 * hidden SEO article and, on phones, a picture of the page inside the boot
 * splash (bootPreview.inc.php). A visitor or crawler whose scripts were slow,
 * blocked or cut short (Google's URL Inspection stops fetching after its
 * resource budget) saw a splash or an empty screen.
 *
 * This draws the real content — profile head and latest posts, or the post
 * and its first comments — as ordinary, accessible, linkable HTML in
 * `<main>`, styled by its own small sheet so it paints before the deferred
 * app stylesheet. It sits above `#_hey_root` as a fixed, scrollable layer
 * while React mounts underneath; once React has painted posts (and the app
 * sheet), the inline handoff below removes the layer in one frame, so the
 * reader never sees content turn back into a skeleton. If the app never
 * mounts, the layer simply stays.
 *
 * Sizes mirror the React components (as bootPreview's do) in fixed pixels.
 */

const HEY_SV_MAX_POSTS = 6;
const HEY_SV_MAX_COMMENTS = 10;

function heyServerViewStyle(): string
{
    $font = '';

    foreach (['400' => 'Reg', '600' => 'Med', '700' => 'Bold'] as $weight => $file) {
        // Same URLs as the app sheet's faces, so one download.
        $font .= '@font-face{font-family:"Sofia Pro Soft";font-weight:' . $weight
            . ';font-display:swap;src:url("/fonts/sofia-pro/SofiaProSoft' . $file . '.woff2") format("woff2")}';
    }

    return '<style id="hey-sv-style">' . $font
        // With the page itself on screen the splash would only cover it. Hidden,
        // not removed: heySvStripLegacy() takes this layer out again for members,
        // who were left with an empty screen until React had painted.
        . '#_hey_boot{display:none}'
        . '#_hey_sv{--t:#1a1a1f;--s:#5c5c68;--c:#fff;--w:#ededf0;--b:#e6e6e9;--g:#f5f5f6;'
        . 'position:fixed;inset:0;z-index:9000;overflow-y:auto;overscroll-behavior:contain;background:var(--g);color:var(--t);'
        . 'font:400 15px/21px "Sofia Pro Soft","Sofia Pro Fallback","Noto Sans Variable",system-ui,sans-serif;'
        . '-webkit-font-smoothing:antialiased;overflow-wrap:anywhere}'
        . 'html.dark #_hey_sv{--t:#f2f2f4;--s:#b4b4be;--c:#131316;--w:#24242d;--b:#272731;--g:#0f0f12}'
        . '#_hey_sv,#_hey_sv *{box-sizing:border-box;margin:0;border:0 solid}'
        . '#_hey_sv a{color:inherit;text-decoration:none}'
        . '#_hey_sv img{display:block;object-fit:cover}'
        . '#_hey_sv .sv-shell{display:flex;justify-content:center;min-height:100%}'
        . '#_hey_sv .sv-rail{display:none;flex:none}'
        . '#_hey_sv .sv-col{width:100%;min-height:100%;background:var(--c);padding-bottom:96px}'
        . '#_hey_sv .sv-side{display:none;flex:none}'
        . '@media(min-width:768px){#_hey_sv .sv-shell{gap:32px;padding:0 20px}#_hey_sv .sv-rail{display:block;width:52px}}'
        . '@media(min-width:796px){#_hey_sv .sv-col{width:672px;flex:none;border-left:1px solid var(--b);border-right:1px solid var(--b)}}'
        . '@media(min-width:960px) and (max-width:1107px),(min-width:1280px){#_hey_sv .sv-rail{width:200px}}'
        . '@media(min-width:1440px){#_hey_sv .sv-rail{width:275px}}'
        . '@media(min-width:1108px){#_hey_sv .sv-side{display:block;width:280px}}'
        . '@media(min-width:1440px){#_hey_sv .sv-side{width:300px}}'
        . '#_hey_sv .sv-bar{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:12px;height:46px;padding:0 16px;'
        . 'background:var(--c);border-bottom:1px solid var(--b);font-weight:600}'
        . '#_hey_sv .sv-bar img{width:24px;height:24px}'
        . '#_hey_sv .sv-cv{position:relative;width:100%;aspect-ratio:1350/400;background:var(--w);overflow:hidden}'
        . '#_hey_sv .sv-cv img{width:100%;height:100%}'
        . '#_hey_sv .sv-av{position:relative;width:96px;height:96px;margin:-48px 0 0 20px;border-radius:28%;overflow:hidden;background:var(--w);border:3px solid var(--c)}'
        . '#_hey_sv .sv-av img{width:100%;height:100%}'
        . '#_hey_sv .sv-hd{padding:12px 20px 16px;border-bottom:1px solid var(--b)}'
        . '#_hey_sv h1{font-size:20px;line-height:26px;font-weight:700}'
        . '#_hey_sv .sv-s{color:var(--s)}'
        . '#_hey_sv .sv-bio{margin-top:12px;white-space:pre-line}'
        . '#_hey_sv .sv-ct{display:flex;gap:16px;margin-top:12px;font-size:14px}'
        . '#_hey_sv .sv-ct b{font-weight:700;color:var(--t)}'
        . '#_hey_sv article{position:relative;padding:12px 20px 12px 72px;border-bottom:1px solid var(--b)}'
        . '#_hey_sv article .sv-pa{position:absolute;left:20px;top:12px;width:40px;height:40px;border-radius:28%;overflow:hidden;background:var(--w)}'
        . '#_hey_sv article .sv-pa img{width:100%;height:100%}'
        . '#_hey_sv .sv-m{display:flex;gap:6px;font-size:14px;line-height:21px;white-space:nowrap;overflow:hidden}'
        . '#_hey_sv .sv-m b{font-weight:600}'
        . '#_hey_sv .sv-tx{margin-top:2px;white-space:pre-line}'
        . '#_hey_sv .sv-tx.sv-clip{max-height:168px;overflow:hidden}'
        . '#_hey_sv .sv-k{margin-top:12px;border:1px solid var(--b);border-radius:14px;overflow:hidden;background:var(--w);max-width:100%}'
        . '#_hey_sv .sv-k img{width:100%;height:100%}'
        . '#_hey_sv .sv-th{position:relative;overflow:hidden;aspect-ratio:1200/637}'
        . '#_hey_sv .sv-th img{position:absolute;inset:0;filter:blur(64px);transform:scale(1.4)}'
        . '#_hey_sv .sv-th img+img{filter:none;transform:none;object-fit:contain}'
        . '#_hey_sv .sv-u{padding:13px 12px 12px;background:var(--c)}'
        . '#_hey_sv .sv-u p{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;font-size:13px;line-height:18px;font-weight:600;-webkit-line-clamp:2}'
        . '#_hey_sv .sv-u p+p{margin-top:6px;font-size:12px;line-height:16.6px;font-weight:400;color:var(--s)}'
        . '#_hey_sv .sv-big{padding:16px 20px;border-bottom:1px solid var(--b)}'
        . '#_hey_sv .sv-big .sv-ah{display:flex;align-items:center;gap:12px}'
        . '#_hey_sv .sv-big .sv-ah .sv-pa{position:static;width:44px;height:44px;flex:none;border-radius:28%;overflow:hidden;background:var(--w)}'
        . '#_hey_sv .sv-big .sv-ah img{width:100%;height:100%}'
        . '#_hey_sv .sv-big .sv-tx{margin-top:12px;font-size:17px;line-height:25px}'
        . '#_hey_sv .sv-big time{display:block;margin-top:12px;font-size:14px}'
        . '#_hey_sv .sv-hx{padding:12px 20px;font-weight:600;border-bottom:1px solid var(--b)}'
        . '#_hey_sv .sv-cover{position:absolute;inset:0;z-index:0}'
        . '#_hey_sv article>*:not(.sv-cover):not(.sv-pa){position:relative;z-index:1;pointer-events:none}'
        . '#_hey_sv article>.sv-pa{z-index:1;pointer-events:none}'
        . '#_hey_sv article a:not(.sv-cover){pointer-events:auto}'
        . '</style>';
}

/** @param array<string, mixed> $account */
function heyServerViewAvatar(array $account, string $transform): string
{
    return heyBootPreviewAvatarUrl($account, $transform);
}

function heyServerViewImage(string $src, string $attributes = '', string $srcSet = '', string $sizes = '100vw'): string
{
    if ($src === '') {
        return '';
    }

    return '<img alt="" src="' . escapeHtml($src) . '"'
        . ($srcSet !== '' ? ' srcset="' . escapeHtml($srcSet) . '" sizes="' . escapeHtml($sizes) . '"' : '')
        . ' decoding="async"' . $attributes . '>';
}

function heyServerViewDate(string $timestamp): string
{
    try {
        $date = new DateTimeImmutable($timestamp);
    } catch (Throwable) {
        return '';
    }

    return '<time datetime="' . escapeHtml($date->format(DateTimeInterface::ATOM)) . '">'
        . escapeHtml($date->format('d.m.Y')) . '</time>';
}

/** Post body as plain lines: markdown, links and Lens handles simplified. */
function heyServerViewText(string $content, int $maxLines): string
{
    $lines = explode("\n", str_replace("\r", '', $content));

    if ($maxLines > 0) {
        $lines = array_slice($lines, 0, $maxLines);
    }

    $out = [];

    foreach ($lines as $line) {
        $line = preg_replace('~@lens/~', '@', $line) ?? $line;
        $out[] = markdownToPlainText($line);
    }

    return escapeHtml(trim(implode("\n", $out)));
}

/** Media of a post, in bootPreview's frames but drawn at every width. */
function heyServerViewMedia(array $metadata, string $content, bool $first): string
{
    $html = heyBootPreviewMedia($metadata, $content, $first);

    if ($html === '') {
        return '';
    }

    // bootPreview hides its pictures above 767px; here they show everywhere.
    $html = preg_replace(
        '~<picture><source media="\(min-width:\d+px\)" srcset="[^"]*">(<img\b[^>]*>)</picture>~',
        '$1',
        $html
    ) ?? $html;

    return strtr($html, [
        'class="hp-k"' => 'class="sv-k"',
        'class="hp-th"' => 'class="sv-th"',
        'class="hp-u"' => 'class="sv-u"'
    ]);
}

/**
 * One post card. A full-card link (`sv-cover`) opens the post; the author
 * name links to the profile.
 *
 * @param array<string, mixed> $post
 */
function heyServerViewPostCard(array $post, string $siteUrl, bool $first): string
{
    $source = ($post['__typename'] ?? '') === 'Repost' && is_array($post['repostOf'] ?? null)
        ? $post['repostOf']
        : $post;

    if (!empty($source['isDeleted']) || postIsSeoExcluded($source)) {
        return '';
    }

    $slug = trim((string) ($source['slug'] ?? ''));
    $metadata = is_array($source['metadata'] ?? null) ? $source['metadata'] : [];

    if ($slug === '' || !empty($metadata['contentWarning'])) {
        return '';
    }

    $content = (string) ($metadata['content'] ?? '');
    $author = is_array($source['author'] ?? null) ? $source['author'] : [];
    $info = resolveAccountInfo($author);
    $handle = trim((string) ($author['username']['localName'] ?? ''));
    $avatar = heyServerViewAvatar($author, 'tr:w-100,h-100,f-webp,q-100');
    $postUrl = $siteUrl . '/posts/' . $slug;
    $text = heyServerViewText($content, 8);

    return '<article>'
        . '<a class="sv-cover" href="' . escapeHtml($postUrl) . '" aria-label="' . escapeHtml(truncatePlainText(markdownToPlainText($content), 80) ?: 'Post') . '"></a>'
        . '<div class="sv-pa">' . heyServerViewImage($avatar, ' width="40" height="40" loading="lazy"') . '</div>'
        . '<div class="sv-m"><a href="' . escapeHtml($siteUrl . $info['canonicalPath']) . '"><b>'
        . escapeHtml($info['displayName']) . '</b></a>'
        . ($handle !== '' ? '<span class="sv-s">@' . escapeHtml($handle) . '</span>' : '')
        . '<span class="sv-s">' . heyServerViewDate((string) ($source['timestamp'] ?? '')) . '</span></div>'
        . ($text !== '' ? '<div class="sv-tx sv-clip">' . $text . '</div>' : '')
        . heyServerViewMedia($metadata, $content, $first)
        . '</article>';
}

/**
 * @param array<string, mixed> $view name, handle, bio, avatarUrl, coverUrl,
 *   coverSrcSet, followers, following, posts (list of Lens posts), siteUrl
 */
function heyServerViewProfile(array $view): string
{
    $name = trim((string) ($view['name'] ?? ''));

    if ($name === '') {
        return '';
    }

    $siteUrl = (string) ($view['siteUrl'] ?? '');
    $handle = trim((string) ($view['handle'] ?? ''));
    $cover = (string) ($view['coverUrl'] ?? '');
    $avatar = (string) ($view['avatarUrl'] ?? '');
    $bio = trim((string) ($view['bio'] ?? ''));
    $counts = '';

    foreach (['following' => 'Following', 'followers' => 'Followers'] as $key => $label) {
        if (is_int($view[$key] ?? null)) {
            $counts .= '<span class="sv-s"><b>' . number_format($view[$key]) . '</b> ' . $label . '</span>';
        }
    }

    $cards = '';
    $shown = 0;

    foreach ((array) ($view['posts'] ?? []) as $post) {
        if (!is_array($post)) {
            continue;
        }

        $card = heyServerViewPostCard($post, $siteUrl, false);

        if ($card !== '') {
            $cards .= $card;

            if (++$shown >= HEY_SV_MAX_POSTS) {
                break;
            }
        }
    }

    return '<div class="sv-bar"><a href="' . escapeHtml($siteUrl !== '' ? $siteUrl : '/') . '" aria-label="Hey">'
        . '<img src="/logo-nav.png" width="24" height="24" alt=""></a><span>' . escapeHtml($name) . '</span></div>'
        . '<div class="sv-cv">' . ($cover !== ''
            // A hair taller than React's cover: an equal-sized picture painted
            // later would restart the LCP clock (see bootPreview).
            ? heyServerViewImage($cover, ' fetchpriority="high" width="1350" height="400"', (string) ($view['coverSrcSet'] ?? ''), '(min-width:796px) 672px, 100vw')
            : '') . '</div>'
        . '<div class="sv-av">' . heyServerViewImage($avatar, ' width="96" height="96"') . '</div>'
        . '<header class="sv-hd"><h1>' . escapeHtml($name) . '</h1>'
        . ($handle !== '' ? '<p class="sv-s">@' . escapeHtml($handle) . '</p>' : '')
        . ($bio !== '' ? '<p class="sv-bio">' . heyServerViewText($bio, 12) . '</p>' : '')
        . ($counts !== '' ? '<div class="sv-ct">' . $counts . '</div>' : '')
        . '</header>'
        . ($cards !== '' ? '<section aria-label="Posts">' . $cards . '</section>' : '');
}

/**
 * @param array<string, mixed> $view post (Lens post), comments (list), siteUrl
 */
function heyServerViewPost(array $view): string
{
    $post = is_array($view['post'] ?? null) ? $view['post'] : null;

    if ($post === null || !empty($post['isDeleted'])) {
        return '';
    }

    $siteUrl = (string) ($view['siteUrl'] ?? '');
    $metadata = is_array($post['metadata'] ?? null) ? $post['metadata'] : [];

    if (!empty($metadata['contentWarning'])) {
        return '';
    }

    $content = (string) ($metadata['content'] ?? '');
    $author = is_array($post['author'] ?? null) ? $post['author'] : [];
    $info = resolveAccountInfo($author);
    $handle = trim((string) ($author['username']['localName'] ?? ''));
    $avatar = heyServerViewAvatar($author, 'tr:w-100,h-100,f-webp,q-100');
    $profileUrl = $siteUrl . $info['canonicalPath'];
    $text = heyServerViewText($content, 0);
    $comments = '';
    $shown = 0;

    foreach ((array) ($view['comments'] ?? []) as $comment) {
        if (!is_array($comment)) {
            continue;
        }

        $card = heyServerViewPostCard($comment, $siteUrl, false);

        if ($card !== '') {
            $comments .= $card;

            if (++$shown >= HEY_SV_MAX_COMMENTS) {
                break;
            }
        }
    }

    return '<div class="sv-bar"><a href="' . escapeHtml($siteUrl !== '' ? $siteUrl : '/') . '" aria-label="Hey">'
        . '<img src="/logo-nav.png" width="24" height="24" alt=""></a><span>Post</span></div>'
        . '<article class="sv-big">'
        . '<div class="sv-ah"><div class="sv-pa">' . heyServerViewImage($avatar, ' width="44" height="44"') . '</div>'
        . '<div><a href="' . escapeHtml($profileUrl) . '"><b>' . escapeHtml($info['displayName']) . '</b></a>'
        . ($handle !== '' ? '<p class="sv-s">@' . escapeHtml($handle) . '</p>' : '') . '</div></div>'
        . ($text !== '' ? '<div class="sv-tx">' . $text . '</div>' : '')
        . heyServerViewMedia($metadata, $content, true)
        . '<span class="sv-s">' . heyServerViewDate((string) ($post['timestamp'] ?? '')) . '</span>'
        . '</article>'
        . ($comments !== '' ? '<section aria-label="Comments">' . $comments . '</section>' : '');
}

/**
 * Removes the layer once React has painted the same content: posts in
 * `#_hey_root` and the app sheet applied, then two frames so that paint has
 * happened. Not while the reader is scrolled into it (that would jump them
 * back to the top); it then waits for them to return to the top. A page with
 * no posts hands off after 8s. If the app failed (index.html failsafe), the
 * layer stays: it is the page.
 */
function heyServerViewHandoffScript(): string
{
    // Waits for React to paint the same page, carries the scroll position over
    // and removes the layer.
    return heyServerViewInlineScript('serverViewHandoff.js');
}

/** A script file of this folder as an inline script, comments stripped. */
function heyServerViewInlineScript(string $file): string
{
    static $scripts = [];

    $scripts[$file] ??= trim((string) preg_replace(
        '#^\s*//.*$\n?#m',
        '',
        (string) @file_get_contents(__DIR__ . '/' . $file)
    ));

    return $scripts[$file] === ''
        ? ''
        : '<script>' . str_replace('</', '<\/', $scripts[$file]) . '</script>';
}

/** True for search/AI crawlers or explicit `?sv=1` preview on collection/stock routes. */
function heyServerViewIsCrawlerRequest(): bool
{
    if (($_GET['sv'] ?? null) === '1') {
        return true;
    }

    $ua = (string) ($_SERVER['HTTP_USER_AGENT'] ?? '');

    return $ua !== '' && preg_match(
        '/Googlebot|Google-InspectionTool|Google-PageRenderer|Storebot-Google|AdsBot-Google|bingbot|BingPreview|YandexBot|DuckDuckBot|Baiduspider|Applebot|OAI-SearchBot|GPTBot|PerplexityBot|ClaudeBot|crawler|spider|slurp/i',
        $ua
    ) === 1;
}

/**
 * Visible server view for collection routes: Home (/), Community (/g/{slug}),
 * and Topic (/topic/{tag}).
 *
 * @param array<string, mixed> $view title, description, coverUrl, iconUrl,
 *   subtitle, posts (list of Lens posts), links (list of [href, label]), siteUrl
 */
function heyServerViewCollection(array $view): string
{
    $title = trim((string) ($view['title'] ?? ''));

    if ($title === '') {
        return '';
    }

    $siteUrl = (string) ($view['siteUrl'] ?? '');
    $description = trim((string) ($view['description'] ?? ''));
    $subtitle = trim((string) ($view['subtitle'] ?? ''));
    $cover = trim((string) ($view['coverUrl'] ?? ''));
    $icon = trim((string) ($view['iconUrl'] ?? ''));

    $cards = '';
    $shown = 0;

    foreach ((array) ($view['posts'] ?? []) as $post) {
        if (!is_array($post)) {
            continue;
        }

        $card = heyServerViewPostCard($post, $siteUrl, $shown === 0);

        if ($card !== '') {
            $cards .= $card;

            if (++$shown >= HEY_SV_MAX_POSTS) {
                break;
            }
        }
    }

    $linksHtml = '';
    foreach ((array) ($view['links'] ?? []) as $link) {
        if (!is_array($link) || empty($link['href']) || empty($link['label'])) {
            continue;
        }
        $linksHtml .= '<a class="sv-s" href="' . escapeHtml((string) $link['href']) . '">'
            . escapeHtml((string) $link['label']) . '</a>';
    }

    return '<div class="sv-bar"><a href="' . escapeHtml($siteUrl !== '' ? $siteUrl : '/') . '" aria-label="Hey">'
        . '<img src="/logo-nav.png" width="24" height="24" alt=""></a><span>' . escapeHtml($title) . '</span></div>'
        . ($cover !== '' ? '<div class="sv-cv">' . heyServerViewImage($cover, ' fetchpriority="high" width="1350" height="400"') . '</div>' : '')
        . ($icon !== '' ? '<div class="sv-av">' . heyServerViewImage($icon, ' width="96" height="96"') . '</div>' : '')
        . '<header class="sv-hd"><h1>' . escapeHtml($title) . '</h1>'
        . ($subtitle !== '' ? '<p class="sv-s">' . escapeHtml($subtitle) . '</p>' : '')
        . ($description !== '' ? '<p class="sv-bio">' . escapeHtml($description) . '</p>' : '')
        . ($linksHtml !== '' ? '<nav class="sv-ct" aria-label="Links">' . $linksHtml . '</nav>' : '')
        . '</header>'
        . ($cards !== '' ? '<section aria-label="Posts">' . $cards . '</section>' : '');
}

/**
 * Visible server view for tokenized stock detail/index pages (/stock, /stock/{symbol}).
 *
 * @param array<string, mixed> $view heading, subtitle, description, bodyHtml, cardImage, siteUrl
 */
function heyServerViewStock(array $view): string
{
    $heading = trim((string) ($view['heading'] ?? ''));

    if ($heading === '') {
        return '';
    }

    $siteUrl = (string) ($view['siteUrl'] ?? '');
    $subtitle = trim((string) ($view['subtitle'] ?? ''));
    $description = trim((string) ($view['description'] ?? ''));
    $cardImage = trim((string) ($view['cardImage'] ?? ''));
    $bodyHtml = (string) ($view['bodyHtml'] ?? '');

    return '<div class="sv-bar"><a href="' . escapeHtml($siteUrl !== '' ? $siteUrl : '/') . '" aria-label="Hey">'
        . '<img src="/logo-nav.png" width="24" height="24" alt=""></a><span>' . escapeHtml($heading) . '</span></div>'
        . '<header class="sv-hd"><h1>' . escapeHtml($heading) . '</h1>'
        . ($subtitle !== '' ? '<p class="sv-s">' . escapeHtml($subtitle) . '</p>' : '')
        . ($description !== '' ? '<p class="sv-bio">' . escapeHtml($description) . '</p>' : '')
        . ($cardImage !== '' ? '<div class="sv-k">' . heyServerViewImage($cardImage, ' width="1200" height="630"') . '</div>' : '')
        . '</header>'
        . ($bodyHtml !== '' ? '<section class="sv-hd">' . $bodyHtml . '</section>' : '');
}

/** Puts the server view in front of `#_hey_root`, instead of the boot splash. */
function heyServerViewAttach(string $html, string $markup): string
{
    if ($markup === '') {
        return $html;
    }

    $rootPattern = '/(<div[^>]*\bid=["\']_hey_root["\'][^>]*>)/i';

    if (preg_match($rootPattern, $html) !== 1) {
        return $html;
    }

    // Marked so the template server view (serverViewPage.inc.php) can take
    // its place when it has one for this page.
    $block = '<!--hey-sv-->' . heyServerViewStyle()
        . '<div id="_hey_sv" data-hey-server-view><div class="sv-shell"><div class="sv-rail"></div>'
        . '<div class="sv-col">' . $markup . '</div><div class="sv-side"></div></div></div>'
        . heyServerViewHandoffScript() . '<!--/hey-sv-->';

    $next = preg_replace_callback(
        $rootPattern,
        static fn (array $match): string => $block . $match[1],
        $html,
        1
    );

    return is_string($next) ? $next : $html;
}
