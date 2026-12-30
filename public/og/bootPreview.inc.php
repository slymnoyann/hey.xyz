<?php

declare(strict_types=1);

/**
 * Phone-only first paint inside `#_hey_boot`.
 *
 * The bundle needs a few seconds on a slow phone and the splash showed only
 * the logo for that long. The head of the page is already known here, so it is
 * drawn at the size and place React paints it; BootSplashRemover then fades
 * this copy out over the real one. Wider screens keep the logo.
 *
 * Nothing here is interactive or announced: the overlay is aria-hidden and
 * ignores pointers. Sizes mirror the React components and are fixed pixels, so
 * a change there should be copied here.
 */

const HEY_BOOT_PREVIEW_MAX_WIDTH = 767;
const HEY_BOOT_BLANK_IMAGE = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';

function heyBootPreviewStyle(): string
{
    $font = '';

    foreach (['400' => 'Reg', '600' => 'Med', '700' => 'Bold'] as $weight => $file) {
        // The app sheet repeats these faces; same URLs, so one download.
        $font .= '@font-face{font-family:"Sofia Pro Soft";font-weight:' . $weight
            . ';font-display:swap;src:url("/fonts/sofia-pro/SofiaProSoft' . $file . '.woff2") format("woff2")}';
    }

    return '<style>' . $font
        . '#_hey_boot .hp{display:none}'
        . '@media(max-width:' . HEY_BOOT_PREVIEW_MAX_WIDTH . 'px){'
        . '#_hey_boot{display:block;overflow:hidden;background:#f5f5f6}'
        . 'html.dark #_hey_boot{background:#0f0f12}'
        . '#_hey_boot .boot-brand{display:none}'
        . '#_hey_boot .hp{display:block;--t:#1a1a1f;--s:#5c5c68;--c:#fff;--w:#ededf0;--b:#e6e6e9;'
        . 'color:var(--t);font:400 15px/21px "Sofia Pro Soft","Sofia Pro Fallback","Noto Sans Variable",system-ui,sans-serif;'
        . '-webkit-font-smoothing:antialiased;overflow-wrap:anywhere}'
        . 'html.dark #_hey_boot .hp{--t:#f2f2f4;--s:#b4b4be;--c:#131316;--w:#24242d;--b:#272731}'
        . '#_hey_boot .hp,#_hey_boot .hp *{box-sizing:border-box;margin:0;border:0 solid}'
        . '#_hey_boot .hp img{display:block;object-fit:cover}'
        . '#_hey_boot .hp i{display:block;background:var(--w);border-radius:999px}'
        . '#_hey_boot .hp-h{position:relative;height:46px;background:var(--c);border-bottom:1px solid var(--b)}'
        . '#_hey_boot .hp-l{position:absolute;left:50%;top:10px;margin-left:-12px}'
        . '#_hey_boot .hp-n{position:absolute;left:0;right:0;bottom:0;height:53px;background:var(--c);border-top:1px solid var(--b);display:flex;justify-content:space-around;align-items:center}'
        . '#_hey_boot .hp-n i{width:24px;height:24px}'
        . '#_hey_boot .hp-x{height:44px;background:var(--c);display:flex;justify-content:space-around;align-items:center}'
        . '#_hey_boot .hp-x i{width:58px;height:13px}'
        . '#_hey_boot .hp-g{height:69px;background:var(--c);display:flex;align-items:center;gap:12px;padding:0 16px 1px}'
        . '#_hey_boot .hp-f{background:var(--c);border-top:1px solid var(--b)}'
        . '#_hey_boot .hp-p{position:relative;padding:8px 16px 44px 64px;border-bottom:1px solid var(--b)}'
        . '#_hey_boot .hp-a{position:absolute;left:16px;top:8px;width:36px;height:36px;border-radius:28%;background:var(--w)}'
        . '#_hey_boot .hp-m{display:flex;gap:6px;height:19px;margin-top:2px;font-size:13px;line-height:20px;white-space:nowrap;overflow:hidden}'
        . '#_hey_boot .hp b{font-weight:600}'
        . '#_hey_boot .hp-gr{position:absolute;left:32px;top:4px;font-size:12px;line-height:16px}'
        . '#_hey_boot .hp-s{color:var(--s)}'
        . '#_hey_boot .hp-b{max-height:147px;overflow:hidden}'
        // The line "Show more" takes under a text cut at seven lines.
        . '#_hey_boot .hp-b.hp-cut{margin-bottom:32px}'
        . '#_hey_boot .hp-b p{min-height:21px}'
        . '#_hey_boot .hp-k{margin-top:12px;border:1px solid var(--b);border-radius:14px;overflow:hidden;background:var(--w);max-width:100%}'
        . '#_hey_boot .hp-k img{width:100%;height:100%}'
        . '#_hey_boot .hp-th{position:relative;overflow:hidden;aspect-ratio:1200/637}'
        . '#_hey_boot .hp-th img{position:absolute;inset:0;filter:blur(64px);transform:scale(1.4)}'
        . '#_hey_boot .hp-th picture+picture img{filter:none;transform:none;object-fit:contain}'
        . '#_hey_boot .hp-u{padding:13px 12px 12px;background:var(--c)}'
        . '#_hey_boot .hp-u p{display:-webkit-box;-webkit-box-orient:vertical;overflow:hidden;font-size:13px;line-height:18px;font-weight:600;-webkit-line-clamp:2}'
        . '#_hey_boot .hp-u p+p{margin-top:6px;font-size:12px;line-height:16.6px;font-weight:400;color:var(--s)}'
        . '#_hey_boot .hp-pr{min-height:100%;background:var(--c)}'
        . '#_hey_boot[data-hey-preview=profile] .hp{height:100%}'
        . '#_hey_boot .hp-cv{position:relative;aspect-ratio:1350/404;width:100%;background:var(--w)}'
        . '#_hey_boot .hp-cv:after{content:"";position:absolute;inset:50% 0 0;background:linear-gradient(transparent,var(--c))}'
        . '#_hey_boot .hp-o{padding:11px 20px 0}'
        . '#_hey_boot .hp-o i{height:13px;margin-top:13px}'
        . '#_hey_boot .hp-cv img{width:100%;height:100%}'
        . '#_hey_boot .hp-av{position:absolute;left:20px;width:96px;height:96px;margin-top:-48px;border-radius:28%;overflow:hidden;background:var(--w)}'
        . '#_hey_boot .hp-av img{width:100%;height:100%}'
        . '#_hey_boot .hp-nm{padding:63px 20px 0;font-size:17px;line-height:22.66px}'
        . '#_hey_boot .hp-nm b{font-weight:700}'
        . '#_hey_boot .hp-nm p{font-size:13px;line-height:17.33px;margin-top:2px;color:var(--s)}'
        . '}</style>';
}

function heyBootPreviewLogo(): string
{
    return '<img class="hp-l" src="/logo-nav.png" width="24" height="24" alt="">';
}

function heyBootPreviewNav(): string
{
    return '<div class="hp-n"><i></i><i></i><i></i><i></i></div>';
}

/** Wide screens get a 1px placeholder so they never download the picture. */
function heyBootPreviewImage(string $src, string $attributes = '', string $srcSet = ''): string
{
    return '<picture><source media="(min-width:' . (HEY_BOOT_PREVIEW_MAX_WIDTH + 1) . 'px)" srcset="'
        . HEY_BOOT_BLANK_IMAGE . '"><img alt="" src="' . escapeHtml($src) . '"'
        . ($srcSet !== '' ? ' srcset="' . escapeHtml($srcSet) . '" sizes="100vw"' : '')
        . $attributes . '></picture>';
}

function heyOgReplaceBootSplash(string $html, string $preview, string $kind): string
{
    if ($preview === '') {
        return $html;
    }

    $block = heyBootPreviewStyle() . '<div class="hp">' . $preview . '</div>';
    $next = preg_replace_callback(
        '/<div\s+id="_hey_boot"([^>]*)>(\s*<img\b[^>]*>\s*)<\/div>/i',
        static fn (array $match): string => '<div id="_hey_boot" data-hey-preview="' . $kind . '"'
            . $match[1] . '>' . $match[2] . $block . '</div>',
        $html,
        1
    );

    return is_string($next) ? $next : $html;
}

/** @param array<string, mixed> $account */
function heyBootPreviewAvatarUrl(array $account, string $transform): string
{
    $url = sanitizeDStorageUrl((string) ($account['metadata']['picture'] ?? ''));

    return isPublicHttpUrl($url) ? contentImageUrl($url, $transform) : '';
}

function heyBootPreviewProfile(string $name, string $handle, string $avatarUrl, string $coverUrl, string $coverSrcSet, string $bio): string
{
    if ($name === '' || $coverUrl === '') {
        return '';
    }

    return '<div class="hp-pr"><div class="hp-h"><span style="position:absolute;left:66px;top:5px;font-size:13px;line-height:17px">'
        . escapeHtml($name) . '</span></div>'
        . '<div class="hp-cv">' . heyBootPreviewImage($coverUrl, ' fetchpriority="high" width="1350" height="400"', $coverSrcSet) . '</div>'
        . '<div class="hp-av">' . ($avatarUrl !== '' ? heyBootPreviewImage($avatarUrl, ' width="96" height="96"') : '') . '</div>'
        . '<div class="hp-nm"><b>' . escapeHtml($name) . '</b><p>@' . escapeHtml($handle) . '</p></div>'
        . '<div class="hp-o"><div style="max-height:84px;overflow:hidden">' . escapeHtml(truncatePlainText($bio, 400))
        . '</div><i style="width:200px"></i><i style="width:240px"></i><i style="width:180px"></i></div></div>'
        . heyBootPreviewNav();
}

/** Frame size of feed media; mirrors resolveFeedMediaFrame for phones. */
function heyBootPreviewFrameStyle(float $ratio, float $maxHeight, bool $fills): string
{
    $width = $fills ? '100%' : 'min(100%,' . round($maxHeight * $ratio, 2) . 'px)';

    // A hair taller than React's: an equal-sized image painted later would
    // round up to a larger one and restart the LCP clock.
    return 'width:' . $width . ';aspect-ratio:' . round($ratio * 0.985, 4) . ';max-height:' . ($maxHeight + 3) . 'px';
}

/** @param array<string, mixed> $metadata */
function heyBootPreviewMedia(array $metadata, string $content, bool $first): string
{
    $priority = $first ? ' fetchpriority="high"' : '';
    $images = [];
    $video = null;

    foreach ([$metadata['image'] ?? null, $metadata['video'] ?? null, ...(array) ($metadata['attachments'] ?? [])] as $index => $media) {
        if (!is_array($media)) {
            continue;
        }

        if ($index === 1 || ($media['__typename'] ?? '') === 'MediaVideo') {
            $video ??= $media;
        } elseif ($index === 0 || ($media['__typename'] ?? '') === 'MediaImage') {
            $images[(string) ($media['item'] ?? '')] = $media;
        }
    }

    if ($video !== null || count($images) === 1) {
        $media = $video ?? reset($images);
        $url = sanitizeDStorageUrl((string) ($media[$video !== null ? 'cover' : 'item'] ?? ''));
        $width = (float) ($media['width'] ?? 0);
        $height = (float) ($media['height'] ?? 0);
        $ratio = $width > 0 && $height > 0 ? min(4, max(0.5, $width / $height)) : 16 / 9;
        $style = heyBootPreviewFrameStyle($ratio, $video !== null ? 325 : 400, $video !== null && $ratio >= 1);

        return '<div class="hp-k" style="' . $style . '">'
            . (isPublicHttpUrl($url) && preg_match('/\.gif(?:$|\?|#)/i', $url) !== 1
                ? heyBootPreviewImage(contentImageUrl($url, 'tr:w-780,f-auto,q-85'), $priority)
                : '')
            . '</div>';
    }

    if ($images !== []) {
        $ratio = match (count($images)) {
            2 => 2,
            4 => 1,
            default => 1.5
        };

        return '<div class="hp-k" style="' . heyBootPreviewFrameStyle($ratio, 400, true) . '"></div>';
    }

    return heyBootPreviewLinkCard($metadata, $content, $priority);
}

/** Only an unfurl that is already cached: this must never fetch. */
function heyBootPreviewLinkCard(array $metadata, string $content, string $priority): string
{
    $link = (string) ($metadata['sharingLink'] ?? '');

    if ($link === '' && preg_match('~https?://[^\s<>"\')\]]+~i', $content, $match) === 1) {
        $link = $match[0];
    }

    $link = preg_replace('/\\\\([!-\/:-@\[-`{-~])/', '$1', rtrim($link, '.,;:!?')) ?? '';
    $host = strtolower((string) (parse_url($link, PHP_URL_HOST) ?? ''));

    // Those render as embeds or quotes, not as a link card.
    if ($host === '' || preg_match('/(^|\.)(x|twitter|youtube|tiktok|spotify|vimeo|hey)\.(com|xyz)$|youtu\.be$/', $host) === 1) {
        return '';
    }

    $cached = heyOgCacheReadUnfurl($link) ?? heyOgCacheReadUnfurl($link . '/');

    if ($cached === null) {
        return '<div class="hp-k" style="height:277px"></div>';
    }

    $card = is_array($cached['payload'] ?? null) ? $cached['payload'] : null;
    $thumbnail = trim((string) ($card['thumbnail_url'] ?? ''));

    if ($card === null || !isPublicHttpUrl($thumbnail)) {
        return '';
    }

    $title = truncatePlainText(trim((string) ($card['title'] ?? '')), 120);
    $description = truncatePlainText(trim((string) ($card['description'] ?? '')), 200);

    return '<div class="hp-k"><div class="hp-th">'
        // Same two layers as LinkPreviewCover: a blurred fill, then the picture.
        . heyBootPreviewImage($thumbnail, $priority)
        . heyBootPreviewImage($thumbnail)
        . '</div><div class="hp-u"><p>' . escapeHtml($title) . '</p><p>' . escapeHtml($description) . '</p></div></div>';
}

/** Posts without a word in them are left out of Discover (isLowSubstanceHighlightsPost). */
function heyBootPreviewShowsPost(array $post): bool
{
    $metadata = is_array($post['metadata'] ?? null) ? $post['metadata'] : [];

    return empty($post['isDeleted'])
        && empty($metadata['contentWarning'])
        && preg_match('/\p{L}/u', markdownToPlainText((string) ($metadata['content'] ?? ''))) === 1;
}

/** @param list<mixed> $posts */
function heyBootPreviewFeed(array $posts): string
{
    $cards = '';
    $shown = 0;

    foreach ($posts as $post) {
        if (!is_array($post) || !heyBootPreviewShowsPost($post)) {
            continue;
        }

        $metadata = $post['metadata'];
        $content = (string) $metadata['content'];
        $author = is_array($post['author'] ?? null) ? $post['author'] : [];
        $handle = trim((string) ($author['username']['localName'] ?? ''));
        $name = trim((string) ($author['metadata']['name'] ?? ''));
        $avatar = heyBootPreviewAvatarUrl($author, 'tr:w-100,h-100,f-webp,q-100');
        $media = heyBootPreviewMedia($metadata, $content, $shown === 0);
        $body = '';
        $rows = explode("\n", $content);
        $lines = count($rows) > 8 ? 8 : 0;

        foreach (array_slice($rows, 0, 8) as $line) {
            $line = preg_replace('~@lens/~', '@', $line) ?? $line;
            $line = markdownToPlainText(preg_replace('~<?https?://[^\s>]+>?~i', '', $line) ?? $line);
            $body .= '<p>' . escapeHtml(mb_substr($line, 0, 400)) . '</p>';
            // About 42 letters fit on a phone's line.
            $lines += max(1, (int) ceil(mb_strlen($line) / 42));
        }

        $group = trim((string) ($post['feed']['group']['metadata']['name'] ?? ''));
        // The "Posted in" line; its words are translated, so only the name.
        $top = $group !== '' ? 22 : 8;

        $cards .= '<div class="hp-p" style="padding-top:' . $top . 'px">'
            . ($group !== '' ? '<b class="hp-s hp-gr">' . escapeHtml($group) . '</b>' : '')
            . '<div class="hp-a" style="top:' . $top . 'px;overflow:hidden">'
            . ($avatar !== '' ? heyBootPreviewImage($avatar, ' width="36" height="36"') : '') . '</div>'
            . '<div class="hp-m"><b>' . escapeHtml($name !== '' ? $name : $handle) . '</b>'
            . '<span class="hp-s">@' . escapeHtml($handle) . '</span></div>'
            . '<div class="hp-b' . ($lines > 7 ? ' hp-cut' : '') . '">' . $body . '</div>' . $media . '</div>';

        if (++$shown >= 2) {
            break;
        }
    }

    if ($cards === '') {
        return '';
    }

    return '<div class="hp-h">' . heyBootPreviewLogo() . '</div>'
        . '<div class="hp-x"><i></i><i></i></div>'
        . '<div class="hp-g"><i style="width:44px;height:44px;border-radius:28%"></i><i style="width:130px;height:13px"></i>'
        . '<i style="width:57px;height:36px;margin-left:auto"></i><i style="width:69px;height:36px"></i></div>'
        . '<div class="hp-f">' . $cards . '</div>' . heyBootPreviewNav();
}
