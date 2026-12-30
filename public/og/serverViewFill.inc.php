<?php

declare(strict_types=1);

/**
 * Fills the templates script/captureServerViewTemplates.mjs extracts from the
 * real React render, so the server view is React's own markup with this
 * page's data in it.
 *
 * Tokens are `{{kind:path[:arg]}}`; a path walks the Lens item exactly as the
 * app receives it (`repostOf.author`). What depends on the viewer (time zone,
 * window width, the decoded size of an image) is left to the small script in
 * serverViewRuntime, which runs the app's own helpers before first paint.
 *
 * Each helper names the TypeScript it mirrors. serverViewFill.test.php checks
 * them against values captured from React.
 */

const HEY_SV_SPACE = '[\s\x{00A0}\x{1680}\x{2000}-\x{200A}\x{2028}\x{2029}\x{202F}\x{205F}\x{3000}\x{FEFF}]';
const HEY_SV_SNAPSHOT_URL = 'https://ik.imagekit.io/lens';
const HEY_SV_THUMBNAIL_URL = 'https://media.orbapi.xyz';
const HEY_SV_STORAGE_URL = 'https://api.grove.storage';
const HEY_SV_IPFS_GATEWAY = 'https://gw.ipfs-lens.dev/ipfs';
const HEY_SV_DEFAULT_AVATAR = 'https://static.hey.xyz/images/default.png';
const HEY_SV_GROVE_WIDTHS = [128, 384, 512, 768];
const HEY_SV_LENS_NAMESPACE = 'lens/';
const HEY_SV_ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';

/** What the runtime finishes in the browser: post bodies and times. */
final class HeySvSlots
{
    /** @var list<array> */
    public array $md = [];

    /** @var list<array{s: string, u: string}> */
    public array $t = [];

    /** @var list<array> translate controls */
    public array $tr = [];

    /** @var list<array{d: string, mt: mixed}> attachment frames */
    public array $f = [];

    /** post.showMore in the page's language (server-view/{locale}/labels.json). */
    public string $showMore = '';

    /** Cover of the post's own link card: the largest picture of a post without media. */
    public string $cover = '';

    /** @var array<string, mixed> Prefetched data handed off to React caches on boot. */
    public array $seed = [];

    /** The data script plus the call into the runtime, placed after the server view. */
    public function script(string $locale): string
    {
        $data = ['f' => $this->f, 'l' => $locale, 'md' => $this->md, 'sm' => $this->showMore, 't' => $this->t, 'tr' => $this->tr];

        if ($this->seed !== []) {
            $data['sd'] = $this->seed;
        }
        // The runtime asks the translate function's cache, as the app does.
        $supabaseUrl = function_exists('heyPublicEnv') ? rtrim((string) heyPublicEnv('VITE_SUPABASE_URL'), '/') : '';
        $supabaseKey = function_exists('heyPublicEnv') ? (string) heyPublicEnv('VITE_SUPABASE_ANON_KEY') : '';

        if ($supabaseUrl !== '' && $supabaseKey !== '') {
            $data['sb'] = ['k' => $supabaseKey, 'u' => $supabaseUrl];
        }

        $json = json_encode(
            $data,
            JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP
        );

        return '<script type="application/json" id="_hey_sv_data">' . $json . '</script>'
            . '<script>window.__HEY_SV_RUN__&&__HEY_SV_RUN__();document.getElementById("_hey_sv")?.setAttribute("data-sv-done","")</script>';
    }
}

function heySvEscape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
}

/** JS String#replace with a string pattern: first occurrence only. */
function heySvReplaceFirst(string $subject, string $search, string $replace): string
{
    $at = strpos($subject, $search);

    return $at === false ? $subject : substr_replace($subject, $replace, $at, strlen($search));
}

/** src/helpers/sanitizeDStorageUrl.ts */
function heySvSanitizeStorageUrl(?string $url): string
{
    if ($url === null || $url === '') {
        return '';
    }

    $gateway = HEY_SV_IPFS_GATEWAY . '/';

    if (preg_match('/^Qm[1-9A-Za-z]{44}/', $url) === 1) {
        return $gateway . $url;
    }

    $url = heySvReplaceFirst($url, 'https://ipfs.io/ipfs/', $gateway);
    $url = heySvReplaceFirst($url, 'ipfs://ipfs/', $gateway);
    $url = heySvReplaceFirst($url, 'ipfs://', $gateway);
    $url = heySvReplaceFirst($url, 'lens://', HEY_SV_STORAGE_URL . '/');

    return heySvReplaceFirst($url, 'ar://', 'https://gateway.arweave.net/');
}

function heySvTransformWidth(string $transform): ?int
{
    return preg_match('/w-(\d+)/', $transform, $match) === 1 ? (int) $match[1] : null;
}

/** src/helpers/imageKit.ts resolveGroveThumbnailWidth */
function heySvGroveWidth(string $transform): int
{
    $requested = heySvTransformWidth($transform);

    if ($requested === null) {
        return 768;
    }

    foreach (HEY_SV_GROVE_WIDTHS as $width) {
        if ($width >= $requested) {
            return $width;
        }
    }

    return HEY_SV_GROVE_WIDTHS[count(HEY_SV_GROVE_WIDTHS) - 1];
}

/** src/helpers/imageKit.ts */
function heySvImageKit(string $url, string $name = ''): string
{
    if ($url === '' || $name === '') {
        return $url;
    }

    $thumbnail = static fn (): string => HEY_SV_THUMBNAIL_URL . '/thumbnailDimension'
        . heySvGroveWidth($name) . '/' . $url;
    $grovePrefix = HEY_SV_STORAGE_URL . '/';

    if (
        str_starts_with($url, $grovePrefix)
        && preg_match('/^[0-9a-f]{64}$/i', substr($url, strlen($grovePrefix))) === 1
    ) {
        return $thumbnail();
    }

    if (
        preg_match('#^' . preg_quote(HEY_SV_IPFS_GATEWAY, '#') . '/[A-Za-z0-9]{46,}$#', $url) === 1
        && heySvGroveWidth($name) <= 384
    ) {
        return $thumbnail();
    }

    if (!str_contains($url, HEY_SV_SNAPSHOT_URL)) {
        return $url;
    }

    $segments = explode('/', $url);
    $existing = null;

    foreach ($segments as $segment) {
        if (str_starts_with($segment, 'tr:')) {
            $existing = $segment;
            break;
        }
    }

    if ($existing !== null) {
        if ($existing === $name) {
            return $url;
        }

        $existingWidth = heySvTransformWidth($existing);
        $requestedWidth = heySvTransformWidth($name);

        if (
            $existingWidth !== null
            && $requestedWidth !== null
            && preg_match('/,f-|,q-|,bl-/', $name) !== 1
            && $existingWidth >= $requestedWidth
        ) {
            return $url;
        }
    }

    $lensIndex = array_search('lens', $segments, true);

    if ($lensIndex === false) {
        $path = $segments[count($segments) - 1];
    } else {
        $pathSegments = array_values(array_filter(
            array_slice($segments, $lensIndex + 1),
            static fn (string $segment): bool => $segment !== ''
        ));

        if ($pathSegments === []) {
            return $url;
        }

        $last = $pathSegments[count($pathSegments) - 1];
        $path = str_starts_with($last, 'tr:')
            ? ($pathSegments[count($pathSegments) - 2] ?? $last)
            : $last;
    }

    return $path === '' ? $url : HEY_SV_SNAPSHOT_URL . '/' . $name . '/' . $path;
}

/** src/helpers/getAvatar.ts */
function heySvAvatar(?array $entity, string $transform): string
{
    if ($entity === null) {
        return HEY_SV_DEFAULT_AVATAR;
    }

    $raw = $entity['metadata']['picture'] ?? null;
    $raw = is_string($raw) && $raw !== '' ? $raw : ($entity['metadata']['icon'] ?? null);
    $raw = is_string($raw) && $raw !== '' ? $raw : HEY_SV_DEFAULT_AVATAR;
    $url = heySvSanitizeStorageUrl($raw);

    if ($url === '' || preg_match('#^https?://#', $url) !== 1) {
        return HEY_SV_DEFAULT_AVATAR;
    }

    return heySvImageKit($url, $transform);
}

/** src/helpers/getAccount.ts sanitizeDisplayName */
function heySvDisplayName(?string $name): ?string
{
    if ($name === null || $name === '') {
        return null;
    }

    $name = preg_replace('/[☑\x{FE0F}✓✔✅]|\x{FFFD}|[\x{25A0}-\x{25A3}\x{25F0}-\x{25F7}\x{25FB}-\x{25FE}]/u', ' ', $name) ?? $name;
    $name = preg_replace('/[\x{200B}-\x{200D}\x{2060}\x{FEFF}]/u', '', $name) ?? $name;
    $name = preg_replace('/' . HEY_SV_SPACE . '+/u', ' ', $name) ?? $name;
    $name = heySvTrim($name);

    return $name === '' ? null : $name;
}

/** JS String#trim: Unicode whitespace and line terminators. */
function heySvTrim(string $value): string
{
    return preg_replace('/^' . HEY_SV_SPACE . '+|' . HEY_SV_SPACE . '+$/u', '', $value) ?? $value;
}

/** src/helpers/formatAddress.ts */
function heySvFormatAddress(?string $address): string
{
    if ($address === null || $address === '') {
        return '';
    }

    $lower = strtolower($address);

    return preg_match('/^0x[a-f0-9]{40}$/', $lower) === 1
        ? substr($lower, 0, 4) . '…' . substr($lower, -4)
        : $lower;
}

/** src/helpers/getAccount.ts: [name, username, link] */
function heySvAccount(?array $account): array
{
    if ($account === null) {
        return ['name' => '...', 'username' => '...', 'link' => ''];
    }

    if (strtolower((string) ($account['owner'] ?? '')) === HEY_SV_ZERO_ADDRESS) {
        return ['name' => 'Deleted account', 'username' => 'deleted', 'link' => ''];
    }

    $username = $account['username'] ?? null;
    $value = is_array($username) ? (string) ($username['value'] ?? '') : '';
    $localName = is_array($username) ? (string) ($username['localName'] ?? '') : '';
    $handle = (str_contains($value, HEY_SV_LENS_NAMESPACE) ? $localName : $value);
    $handle = $handle !== '' ? $handle : heySvFormatAddress($account['address'] ?? null);

    return [
        'link' => is_array($username) && str_contains($value, HEY_SV_LENS_NAMESPACE)
            ? '/u/' . $localName
            : '/account/' . ($account['address'] ?? ''),
        'name' => heySvDisplayName($account['metadata']['name'] ?? null) ?? $handle,
        'username' => (is_array($username) ? '' : '#') . $handle,
    ];
}

/** Walk `a.b.c` through the item; an empty path is the item itself. */
function heySvPath(array $item, string $path): mixed
{
    if ($path === '') {
        return $item;
    }

    $node = $item;

    foreach (explode('.', $path) as $key) {
        if (!is_array($node) || !array_key_exists($key, $node)) {
            return null;
        }

        $node = $node[$key];
    }

    return $node;
}

/** Media in capture order: image, video, then attachments. */
function heySvMedia(?array $post, int $index): ?array
{
    $metadata = is_array($post['metadata'] ?? null) ? $post['metadata'] : [];
    $items = [];

    // The order captureServerViewTemplates.mjs numbers them in.
    foreach (['image', 'video'] as $field) {
        if (is_array($metadata[$field] ?? null)) {
            $items[] = $metadata[$field];
        }
    }

    foreach ($metadata['attachments'] ?? [] as $attachment) {
        if (is_array($attachment)) {
            $items[] = $attachment;
        }
    }

    return $items[$index] ?? null;
}

/** `author.pic` → [entity path, field]. */
function heySvSplitField(string $path): array
{
    $at = strrpos($path, '.');

    return $at === false ? ['', $path] : [substr($path, 0, $at), substr($path, $at + 1)];
}

function heySvImageUrl(array $item, string $path, string $transform): string
{
    [$entityPath, $field] = heySvSplitField($path);
    $entity = heySvPath($item, $entityPath);
    $entity = is_array($entity) ? $entity : null;

    if ($field === 'pic' || $field === 'icon') {
        return heySvAvatar($entity, $transform);
    }

    if ($field === 'cover') {
        $url = heySvSanitizeStorageUrl($entity['metadata']['coverPicture'] ?? null);

        return heySvImageKit($url, $transform);
    }

    if (preg_match('/^m(\d+)(cover)?$/', $field, $match) === 1) {
        $media = heySvMedia($entity, (int) $match[1]);
        $raw = isset($match[2]) ? ($media['cover'] ?? null) : ($media['item'] ?? null);

        return heySvImageKit(heySvSanitizeStorageUrl(is_string($raw) ? $raw : null), $transform);
    }

    return '';
}

/** src/components/Post/PostAvatar.tsx: the letter behind the avatar. */
function heySvInitial(?array $account): string
{
    $name = heySvTrim((string) ($account['metadata']['name'] ?? ''));
    $name = $name !== '' ? $name : heySvTrim((string) ($account['username']['localName'] ?? ''));

    if ($name === '') {
        return '?';
    }

    $first = mb_substr($name, 0, 1, 'UTF-8');

    // charAt(0) splits astral characters; the lone surrogate renders as U+FFFD.
    if (mb_ord($first, 'UTF-8') > 0xFFFF) {
        return "\u{FFFD}";
    }

    return mb_strtoupper($first === 'i' ? 'İ' : $first, 'UTF-8');
}

/** Intl.NumberFormat(locale) for a whole number, from the captured intl.json. */
function heySvNumber(int $value, array $intl): string
{
    return number_format($value, 0, $intl['decimal'] ?? '.', $intl['group'] ?? ',');
}

/** src/components/Shared/Transitions/DigitPopIn.tsx */
function heySvDigits(string $value): string
{
    $out = '';

    foreach (mb_str_split($value, 1, 'UTF-8') as $char) {
        $out .= '<span class="t-digit">' . heySvEscape($char) . '</span>';
    }

    return $out;
}

function heySvStat(array $item, string $name): int
{
    // Page templates hold the page's post under `post`.
    $item = is_array($item['post'] ?? null) && !isset($item['stats']) ? $item['post'] : $item;
    $target = ($item['__typename'] ?? '') === 'Repost' && is_array($item['repostOf'] ?? null)
        ? $item['repostOf']
        : $item;
    $stats = is_array($target['stats'] ?? null) ? $target['stats'] : [];
    $total = 0;

    foreach (explode('+', $name) as $field) {
        $total += (int) ($stats[$field] ?? 0);
    }

    return $total;
}

/**
 * Post body before the runtime renders it with the app's parser: paragraphs
 * and line breaks as src/helpers/markup/parseLightMarkup.ts lays them out.
 */
function heySvMarkupFallback(string $content): string
{
    $content = str_replace(["\r\n", "\r"], "\n", $content);
    $out = '';

    foreach (preg_split('/\n{2,}/', heySvTrim($content)) ?: [] as $paragraph) {
        if ($paragraph === '') {
            continue;
        }

        $lines = array_map('heySvEscape', explode("\n", $paragraph));
        $out .= '<p>' . implode('<br>', $lines) . '</p>';
    }

    return $out;
}

/**
 * Relative label until the runtime swaps in the viewer's own clock; the same
 * thresholds as src/helpers/datetime/formatRelativeOrAbsolute.ts.
 */
function heySvTimeAgo(string $timestamp, array $intl, int $now): string
{
    $time = strtotime($timestamp);

    if ($time === false) {
        return '';
    }

    $seconds = max(0, $now - $time);
    $units = $intl['relative'] ?? [];

    foreach ([['minute', 60, 3600], ['hour', 3600, 86400], ['day', 86400, 604800]] as [$unit, $size, $limit]) {
        if ($seconds < $limit) {
            $count = max($unit === 'minute' ? 0 : 1, intdiv($seconds, $size));
            $pattern = $units[$unit] ?? '{n}' . $unit[0];

            return $seconds < 60 && isset($units['now'])
                ? $units['now']
                : str_replace('{n}', (string) $count, $pattern);
        }
    }

    $months = $intl['months'] ?? [];
    $label = gmdate('j', $time) . ' ' . ($months[(int) gmdate('n', $time) - 1] ?? gmdate('M', $time));

    return gmdate('Y', $time) === gmdate('Y', $now) ? $label : $label . ' ' . gmdate('Y', $time);
}

/** Group link: the readable slug when public/group-slugs.json has one. */
function heySvGroupPath(?array $group, array $slugs): string
{
    $address = (string) ($group['address'] ?? '');
    $slug = $slugs[strtolower($address)] ?? null;

    return '/g/' . ($slug ?? $address);
}

/** src/i18n/suggestedGroupCatalog.ts resolveSuggestedGroupCopy, then metadata. */
function heySvGroupName(?array $group, array $catalog): string
{
    $address = strtolower((string) ($group['address'] ?? ''));

    return $catalog[$address] ?? heySvTrim((string) ($group['metadata']['name'] ?? ''));
}

/**
 * @param array{catalog?: array<string,string>, intl?: array, now?: int, slugs?: array<string,string>} $context
 */
function heySvFill(string $template, array $item, array $context): string
{
    // helpers/feedLcpImage.ts buildCoverLcpSrcSet: the 2016w retina candidate
    // exists only when the cover URL carries an ImageKit transform.
    return preg_replace('#, (?![^,"]*/tr:)[^,"\s]+ 2016w#', '', heySvFillTokens($template, $item, $context))
        ?? '';
}

function heySvFillTokens(string $template, array $item, array $context): string
{
    $intl = $context['intl'] ?? [];
    $now = $context['now'] ?? time();

    if (str_contains($template, '<!--opt:pbadge:')) {
        $tiers = is_array($context['tiers'] ?? null) ? $context['tiers'] : [];
        $template = preg_replace_callback(
            '/<!--opt:pbadge:([^>]+)-->([\s\S]*?)<!--\/opt:pbadge:\1-->/',
            static function (array $match) use ($item, $tiers): string {
                $account = heySvPath($item, $match[1]);
                $addr = is_array($account) ? strtolower((string) ($account['address'] ?? '')) : '';
                $tier = $addr !== '' ? (int) ($tiers[$addr] ?? 0) : 0;

                return $tier >= 1 && $tier <= 3 ? $match[2] : '';
            },
            $template
        ) ?? $template;
    }

    return preg_replace_callback(
        '/\{\{([a-z]+):([^}:]*)(?::([^}]*))?\}\}/',
        static function (array $match) use ($context, $intl, $item, $now): string {
            [, $kind, $path] = $match;
            $arg = $match[3] ?? '';

            switch ($kind) {
                case 'psrc':
                    $account = heySvPath($item, $path);
                    $addr = is_array($account) ? strtolower((string) ($account['address'] ?? '')) : '';
                    $tier = $addr !== '' ? (int) ($context['tiers'][$addr] ?? 0) : 0;
                    $urls = [
                        1 => 'https://static.hey.xyz/basic.png',
                        2 => 'https://static.hey.xyz/pro.png',
                        3 => 'https://static.hey.xyz/ultra.png',
                    ];

                    return heySvEscape($urls[$tier] ?? '');

                case 'palt':
                    $account = heySvPath($item, $path);
                    $addr = is_array($account) ? strtolower((string) ($account['address'] ?? '')) : '';
                    $tier = $addr !== '' ? (int) ($context['tiers'][$addr] ?? 0) : 0;
                    $alt = $context['labels']['premium']['alt'][(string) $tier]
                        ?? $context['labels']['premium']['alt'][$tier]
                        ?? ([1 => 'Basic', 2 => 'Pro', 3 => 'Ultra'][$tier] ?? '');

                    return heySvEscape((string) $alt);

                case 'ptitle':
                    $account = heySvPath($item, $path);
                    $addr = is_array($account) ? strtolower((string) ($account['address'] ?? '')) : '';
                    $tier = $addr !== '' ? (int) ($context['tiers'][$addr] ?? 0) : 0;
                    $title = $context['labels']['premium']['title'][(string) $tier]
                        ?? $context['labels']['premium']['title'][$tier]
                        ?? ([1 => 'Hey Premium Basic', 2 => 'Hey Premium Pro', 3 => 'Hey Premium Ultra'][$tier] ?? '');

                    return heySvEscape((string) $title);

                case 'clbl':
                    $n = (int) ($context['counts'][$path] ?? 0);
                    $counts = is_array($context['labels']['counts'] ?? null) ? $context['labels']['counts'] : [];

                    if ($path === 'followers') {
                        return heySvEscape((string) ($n === 1 ? ($counts['follower'] ?? 'Follower') : ($counts['followers'] ?? 'Followers')));
                    }

                    if ($path === 'posts') {
                        return heySvEscape((string) ($n === 1 ? ($counts['post'] ?? 'Post') : ($counts['posts'] ?? 'Posts')));
                    }

                    return '';

                case 'earnings':
                    $wei = is_string($context['earningsWei'] ?? null) ? $context['earningsWei'] : null;

                    if ($wei === null) {
                        return '';
                    }

                    return heySvEscape(heySvFormatEarnings($wei, $path === 'narrow', $intl));

                case 'text':
                    [$entityPath, $field] = heySvSplitField($path);
                    $entity = heySvPath($item, $entityPath);
                    $entity = is_array($entity) ? $entity : null;

                    if ($field === 'body') {
                        return heySvEscape((string) ($entity['metadata']['content'] ?? ''));
                    }

                    if (($entity['__typename'] ?? '') === 'Account') {
                        return heySvEscape(match ($field) {
                            'bio' => (string) ($entity['metadata']['bio'] ?? ''),
                            'loc' => heySvAttribute($entity, 'location'),
                            default => heySvAccount($entity)['name'],
                        });
                    }

                    return heySvEscape(heySvGroupName($entity, $context['catalog'] ?? []));

                case 'handle':
                    $account = heySvPath($item, $path);

                    return heySvEscape(heySvAccount(is_array($account) ? $account : null)['username']);

                case 'initial':
                    $account = heySvPath($item, $path);

                    return heySvEscape(heySvInitial(is_array($account) ? $account : null));

                case 'img':
                    return heySvEscape(heySvImageUrl($item, $path, $arg));

                case 'raw':
                    $value = heySvPath($item, $path);

                    return is_scalar($value) ? heySvEscape((string) $value) : '';

                case 'grouppath':
                    $group = heySvPath($item, $path);

                    return heySvEscape(heySvGroupPath(is_array($group) ? $group : null, $context['slugs'] ?? []));

                case 'markup':
                    [$entityPath, $field] = heySvSplitField($path);
                    $post = heySvPath($item, $entityPath);
                    $post = is_array($post) ? $post : [];
                    $content = (string) ($field === 'bio'
                        ? ($post['metadata']['bio'] ?? '')
                        : ($post['metadata']['content'] ?? ''));
                    $fallback = heySvMarkupFallback($content);

                    if (!isset($context['slots'])) {
                        return $fallback;
                    }

                    // A bio's mentions come from its text (getMentions).
                    $slot = $field === 'bio'
                        ? ['c' => $content, 'g' => 1, 'k' => 1]
                        : ['k' => $arg === 'k1' ? 1 : 0, 'mt' => $post['metadata'] ?? null];

                    if ($field !== 'bio' && !empty($post['mentions'])) {
                        $slot['m'] = $post['mentions'];
                    }

                    // Only profile feed rows clamp long bodies ("show more").
                    if ($field !== 'bio' && (str_contains($path, 'quoteOf') || empty($context['feedRow']))) {
                        $slot['q'] = 1;
                    }

                    $context['slots']->md[] = $slot;

                    return '<!--sv-md:' . (count($context['slots']->md) - 1) . '-->' . $fallback;

                case 'frame':
                    // Attachments.tsx sizes this frame from the window: the runtime
                    // does it with the same helpers.
                    if (!isset($context['slots'])) {
                        return '';
                    }

                    $post = heySvPath($item, $path);
                    $depth = substr_count($path, 'quoteOf');
                    $context['slots']->f[] = [
                        'd' => $depth === 0 ? 'feed' : ($depth === 1 ? 'quoted' : 'quotedNested'),
                        'mt' => is_array($post) ? ($post['metadata'] ?? null) : null,
                        'x' => $arg === 'x' ? 1 : 0,
                    ];

                    return '<!--sv-f:' . (count($context['slots']->f) - 1) . '-->';

                case 'dim':
                    [$entityPath, $field] = heySvSplitField($path);
                    $post = heySvPath($item, $entityPath);
                    $media = preg_match('/^m(\d+)$/', $field, $match) === 1
                        ? heySvMedia(is_array($post) ? $post : null, (int) $match[1])
                        : null;
                    $value = $media[$arg === 'h' ? 'height' : 'width'] ?? null;

                    return is_numeric($value) ? (string) (int) $value : '';

                case 'joined':
                    $account = heySvPath($item, $path);

                    return heySvEscape(heySvJoined((string) ($account['createdAt'] ?? ''), $context['locale'] ?? 'en', $intl));

                case 'link':
                    $account = is_array($item['account'] ?? null) ? $item['account'] : [];
                    $link = heySvProfileLink($path === 'web' ? 'website' : 'x', heySvAttribute($account, $path === 'web' ? 'website' : 'x'));

                    if ($link === null) {
                        return '';
                    }

                    return heySvEscape(match ($arg) {
                        'href' => $link['href'],
                        default => $link['label'],
                    });

                case 'trslot':
                case 'trbio':
                    if (!isset($context['slots'])) {
                        return '';
                    }

                    $entity = heySvPath($item, $path);
                    $entity = is_array($entity) ? $entity : [];
                    $context['slots']->tr[] = $kind === 'trbio'
                        ? ['c' => (string) ($entity['metadata']['bio'] ?? ''), 'r' => 1]
                        : ['mt' => $entity['metadata'] ?? null];

                    return '<!--sv-tr:' . (count($context['slots']->tr) - 1) . '-->';

                case 'digits':
                    $value = heySvStat($item, $path);

                    return $value > 0 ? heySvDigits(heySvActionCount($value)) : '';

                case 'dtitle':
                    $value = heySvStat($item, $path);

                    return $value > 0 ? ' title="' . heySvEscape(heySvActionCount($value)) . '"' : '';

                case 'stat':
                    return heySvEscape(heySvActionCount(heySvStat($item, $path)));

                case 'sttl':
                    $value = heySvStat($item, $path);
                    $titles = $context['titles'][$path] ?? null;

                    if (!is_array($titles)) {
                        return '';
                    }

                    if ($value <= 0 && is_string($titles['z'] ?? null)) {
                        return $titles['z'];
                    }

                    return str_replace(
                        '{{stat:' . $path . '}}',
                        heySvEscape(heySvActionCount($value)),
                        (string) ($titles['n'] ?? '')
                    );

                case 'count':
                    return heySvEscape(heySvNumber((int) ($context['counts'][$path] ?? 0), $intl));

                case 'timeago':
                case 'timelabel':
                case 'timetitle':
                    $post = heySvPath($item, $path);
                    $timestamp = (string) (is_array($post) ? ($post['timestamp'] ?? '') : '');

                    if ($kind === 'timeago' && isset($context['slots']) && $timestamp !== '') {
                        $context['slots']->t[] = [
                            's' => $timestamp,
                            'u' => heySvAccount(is_array($post['author'] ?? null) ? $post['author'] : null)['username'],
                        ];
                        $slot = '<!--sv-t:' . (count($context['slots']->t) - 1) . '-->';

                        return $slot . heySvEscape(heySvTimeAgo($timestamp, $intl, $now));
                    }

                    return heySvEscape($kind === 'timeago'
                        ? heySvTimeAgo($timestamp, $intl, $now)
                        : heySvTimeTitle($timestamp, $intl, $kind === 'timelabel' ? heySvAccount(
                            is_array($post['author'] ?? null) ? $post['author'] : null
                        )['username'] : null));
            }

            return '';
        },
        $template
    ) ?? $template;
}

function heySvAttribute(?array $account, string $key): string
{
    foreach ($account['metadata']['attributes'] ?? [] as $attribute) {
        if (is_array($attribute) && ($attribute['key'] ?? null) === $key) {
            return (string) ($attribute['value'] ?? '');
        }
    }

    return '';
}

/** Absolute time in UTC until the runtime renders it in the viewer's zone. */
function heySvTimeTitle(string $timestamp, array $intl, ?string $username): string
{
    $time = strtotime($timestamp);

    if ($time === false) {
        return '';
    }

    $months = $intl['months'] ?? [];
    $label = gmdate('G:i', $time) . ' · ' . gmdate('j', $time) . ' '
        . ($months[(int) gmdate('n', $time) - 1] ?? gmdate('M', $time)) . ' ' . gmdate('Y', $time);

    return $username === null || heySvTrim($username) === '' ? $label : $label . ' · @' . heySvTrim($username);
}

/** Twin of shapeKey in script/serverViewTemplate.mjs: picks the row template. */
function heySvShapeKey(array $item): string
{
    return ($item['__typename'] ?? '') === 'Repost'
        ? 'R:' . heySvPostShape(is_array($item['repostOf'] ?? null) ? $item['repostOf'] : null, 0)
        : 'P:' . heySvPostShape($item, 0);
}

function heySvPostShape(?array $post, int $depth): string
{
    if ($post === null) {
        return '-';
    }

    $metadata = is_array($post['metadata'] ?? null) ? $post['metadata'] : [];
    $media = [];
    $main = $metadata['image'] ?? $metadata['video'] ?? $metadata['audio'] ?? null;

    foreach (array_merge(is_array($main) ? [$main] : [], $metadata['attachments'] ?? []) as $entry) {
        $type = strtolower((string) ($entry['type'] ?? $entry['__typename'] ?? ''));
        $media[] = str_contains($type, 'video') ? 'v' : (str_contains($type, 'audio') ? 'a' : 'i');
    }

    $key = ($metadata['__typename'] ?? '?')
        . (!empty($post['feed']['group']) ? 'g' : '')
        . (($metadata['content'] ?? '') !== '' && ($metadata['content'] ?? null) !== null ? '' : 'e')
        . (!empty($metadata['contentWarning']) ? 'w' : '')
        . (!empty($post['isDeleted']) ? 'x' : '')
        . 'm' . implode('', $media);

    if ($depth === 0) {
        $key .= 'q(' . (is_array($post['quoteOf'] ?? null) ? heySvPostShape($post['quoteOf'], 1) : '') . ')'
            . (!empty($post['commentOn']) ? 'c' : '');
    }

    return $key;
}

/** Apollo's cache key: posts by id, accounts and groups by address. */
function heySvEntityId(array $node): ?string
{
    $type = $node['__typename'] ?? null;

    if (($type === 'Post' || $type === 'Repost') && isset($node['id'])) {
        return 'p:' . $node['id'];
    }

    if (($type === 'Account' || $type === 'Group') && isset($node['address'])) {
        return $type[0] . ':' . strtolower((string) $node['address']);
    }

    return null;
}

/**
 * Apollo merges every copy of a post by id, so a thread root that arrived in
 * its own query is complete wherever it is referenced. Do the same here.
 *
 * @param list<array> $responses Lens `data` objects.
 * @return array<string, array> cache key → most complete copy
 */
function heySvIndexPosts(array $responses): array
{
    $index = [];
    $walk = static function (mixed $node) use (&$walk, &$index): void {
        if (!is_array($node)) {
            return;
        }

        $id = heySvEntityId($node);

        if ($id !== null) {
            $index[$id] = isset($index[$id]) ? array_replace_recursive($index[$id], $node) : $node;
        }

        foreach ($node as $value) {
            $walk($value);
        }
    };

    foreach ($responses as $response) {
        $walk($response);
    }

    return $index;
}

function heySvMergePosts(mixed $node, array $index, int $depth = 0): mixed
{
    if (!is_array($node) || $depth > 6) {
        return $node;
    }

    $id = heySvEntityId($node);

    if ($id !== null && isset($index[$id])) {
        $node = array_replace_recursive($index[$id], $node);
    }

    foreach ($node as $key => $value) {
        if (is_array($value)) {
            $node[$key] = heySvMergePosts($value, $index, $depth + 1);
        }
    }

    return $node;
}

/**
 * src/components/Account/FounderCommunities.tsx: communities the account
 * created, hidden ones left out, by name in the reader's language.
 *
 * @param list<array> $groups FounderGroups items
 * @param list<string> $hidden lowercased addresses (server-view/hidden-groups.json)
 * @return list<array>
 */
function heySvFounderGroups(array $groups, string $owner, array $hidden, array $catalog, string $locale): array
{
    $owner = strtolower($owner);
    $hidden = array_flip($hidden);
    $out = array_values(array_filter(
        $groups,
        static fn (mixed $group): bool => is_array($group)
            && !isset($hidden[strtolower((string) ($group['address'] ?? ''))])
            && ($group['owner'] ?? '') !== ''
            && strtolower((string) $group['owner']) === $owner
    ));
    $name = static fn (array $group): string => ($catalog[strtolower((string) $group['address'])] ?? '')
        ?: (heySvTrim((string) ($group['metadata']['name'] ?? '')) ?: (string) $group['address']);
    $collator = class_exists(Collator::class) ? new Collator($locale) : null;

    usort($out, static fn (array $a, array $b): int => $collator
        ? (int) $collator->compare($name($a), $name($b))
        : strcmp($name($a), $name($b)));

    return $out;
}

/** "Dec 2024" as Intl.DateTimeFormat(locale, {month: "short", year: "numeric"}). */
function heySvJoined(string $timestamp, string $locale, array $intl): string
{
    $time = strtotime($timestamp);

    if ($time === false) {
        return '';
    }

    if (class_exists(IntlDatePatternGenerator::class) && class_exists(IntlDateFormatter::class)) {
        $tag = $locale === 'zh' ? 'zh-CN' : $locale;
        $pattern = (new IntlDatePatternGenerator($tag))->getBestPattern('MMMy');
        $formatted = $pattern ? (new IntlDateFormatter($tag, 0, 0, 'UTC', null, $pattern))->format($time) : false;

        if (is_string($formatted)) {
            return $formatted;
        }
    }

    $months = $intl['months'] ?? [];

    return ($months[(int) gmdate('n', $time) - 1] ?? gmdate('M', $time)) . ' ' . gmdate('Y', $time);
}

/** src/helpers/normalizeProfileExternalLink.ts */
function heySvProfileLink(string $attribute, string $raw): ?array
{
    $trimmed = heySvTrim($raw);

    if ($trimmed === '') {
        return null;
    }

    if ($attribute === 'x') {
        $value = preg_replace('#^https?://#i', '', $trimmed) ?? $trimmed;
        $value = preg_replace('#^(?:www\.|mobile\.)?(?:x|twitter)\.com/#i', '', $value) ?? $value;
        $value = preg_replace('#^[@/]+#', '', $value) ?? $value;
        $handle = heySvTrim(preg_split('#[/?\#]#', $value)[0] ?? '');

        return $handle === '' ? null : ['href' => "https://x.com/$handle", 'label' => "@$handle"];
    }

    $candidate = preg_match('#^https?://#i', $trimmed) === 1 ? $trimmed : 'https://' . ltrim($trimmed, '/');
    $parts = parse_url($candidate);

    if (!is_array($parts) || empty($parts['host'])) {
        $stripped = ltrim(preg_replace('#^https?://#i', '', $trimmed) ?? $trimmed, '/');

        return $stripped === '' ? null : ['href' => "https://$stripped", 'label' => $stripped];
    }

    $tracking = ['fbclid', 'gclid', 'ref', 's', 't', 'utm_campaign', 'utm_content', 'utm_medium', 'utm_source', 'utm_term'];
    $query = [];

    foreach (explode('&', (string) ($parts['query'] ?? '')) as $pair) {
        if ($pair !== '' && !in_array(strtolower(urldecode(explode('=', $pair)[0])), $tracking, true)) {
            $query[] = $pair;
        }
    }

    $host = strtolower((string) $parts['host']) . (isset($parts['port']) ? ':' . $parts['port'] : '');
    $path = (string) ($parts['path'] ?? '');
    $path = $path === '' ? '/' : $path;
    $search = $query === [] ? '' : '?' . implode('&', $query);
    $hash = isset($parts['fragment']) ? '#' . $parts['fragment'] : '';
    $scheme = strtolower((string) ($parts['scheme'] ?? 'https'));

    return [
        'href' => "$scheme://$host$path$search$hash",
        'label' => (preg_replace('/^www\./i', '', $host) ?? $host) . rtrim($path, '/') . $search,
    ];
}

/**
 * Format 18-decimal wei string as GHO amount, matching
 * formatNativeTokenAmountLabel / ProfileAuthorSocialPaymentTotal.tsx.
 */
function heySvFormatEarnings(string $wei, bool $narrow, array $intl): string
{
    $clean = ltrim(preg_replace('/\D/', '', $wei) ?? '', '0');

    if ($clean === '') {
        return '';
    }

    $padded = str_pad($clean, 19, '0', STR_PAD_LEFT);
    $whole = substr($padded, 0, -18);
    $frac = substr($padded, -18);
    $amount = (float) ($whole . '.' . $frac);

    if (!is_finite($amount) || $amount <= 0) {
        return '';
    }

    $dec = (string) ($intl['decimal'] ?? '.');
    $grp = (string) ($intl['group'] ?? ',');

    if ($narrow) {
        if ($amount >= 1_000_000) {
            $s = rtrim(rtrim(number_format($amount / 1_000_000, 1, '.', ''), '0'), '.');
            return str_replace('.', $dec, $s) . 'M';
        }
        if ($amount >= 1_000) {
            $s = rtrim(rtrim(number_format($amount / 1_000, 1, '.', ''), '0'), '.');
            return str_replace('.', $dec, $s) . 'K';
        }
        $s = rtrim(rtrim(number_format($amount, 1, '.', ''), '0'), '.');
        return str_replace('.', $dec, $s);
    }

    // formatLocaleDecimalAmount: up to four fraction digits, trailing zeros dropped.
    if ($amount < 0.0001) {
        return '<0.0001 GHO';
    }

    $formatted = number_format($amount, 4, '.', ',');
    if (str_contains($formatted, '.')) {
        $formatted = rtrim(rtrim($formatted, '0'), '.');
    }
    $formatted = str_replace([',', '.'], ["\x00", $dec], $formatted);
    $formatted = str_replace("\x00", $grp, $formatted);

    return $formatted . ' GHO';
}

/**
 * Drop the profile details this account does not have (Account/Details.tsx):
 * the template marks each optional item with `<!--opt:key-->` comments.
 *
 * @param list<array> $siblings other accounts of the same owner
 */
function heySvProfileOptionals(
    string $html,
    array $account,
    array $siblings,
    int $tier = 0,
    ?string $earningsWei = null
): string
{
    $hasEarnings = is_string($earningsWei) && ltrim(preg_replace('/\D/', '', $earningsWei) ?? '', '0') !== '';
    $keep = [
        'bio' => heySvTrim((string) ($account['metadata']['bio'] ?? '')) !== '',
        'earnings' => $hasEarnings,
        'gift' => $tier !== 3,
        'joined' => !empty($account['createdAt']),
        'loc' => heySvAttribute($account, 'location') !== '',
        'other' => $siblings !== [],
        'web' => heySvProfileLink('website', heySvAttribute($account, 'website')) !== null,
        'x' => heySvProfileLink('x', heySvAttribute($account, 'x')) !== null,
    ];
    $keep['metarow'] = $keep['loc'] || $keep['joined'];

    foreach ($keep as $key => $on) {
        $pattern = '/<!--opt:' . $key . '-->([\s\S]*?)<!--\/opt:' . $key . '-->/';
        $html = preg_replace($pattern, $on ? '$1' : '', $html) ?? $html;
    }

    return $html;
}

/** helpers/postActionCountCap formatPostActionDisplayCount: 0–999, then "+1k". */
function heySvActionCount(int $count): string
{
    return $count >= 1000 ? '+1k' : (string) max(0, $count);
}

/** Pure-PHP big-int hex (0x…) to unsigned decimal string; no bcmath/gmp needed. */
function heySvHexToDec(string $hex): string
{
    $clean = ltrim(strtolower(preg_replace('/^0x/i', '', trim($hex)) ?? ''), '0');

    if ($clean === '' || !ctype_xdigit($clean)) {
        return '0';
    }

    $digits = [0];

    for ($i = 0, $len = strlen($clean); $i < $len; $i++) {
        $carry = hexdec($clean[$i]);

        for ($j = 0, $count = count($digits); $j < $count; $j++) {
            $value = $digits[$j] * 16 + $carry;
            $digits[$j] = $value % 10;
            $carry = intdiv($value, 10);
        }

        while ($carry > 0) {
            $digits[] = $carry % 10;
            $carry = intdiv($carry, 10);
        }
    }

    return implode('', array_reverse($digits));
}

/**
 * AccountFeed.tsx: prepend a valid pinned post and drop any duplicate copy
 * (direct or repost) from the feed list.
 *
 * @param list<array> $items
 * @return list<array>
 */
function heySvPrependPinned(array $items, ?array $pinned): array
{
    if (!is_array($pinned)) {
        return $items;
    }

    $target = ($pinned['__typename'] ?? '') === 'Repost' ? ($pinned['repostOf'] ?? null) : $pinned;

    if (!is_array($target) || ($target['__typename'] ?? '') !== 'Post' || !empty($target['isDeleted'])) {
        return $items;
    }

    $pinnedId = (string) ($target['id'] ?? '');

    if ($pinnedId === '') {
        return $items;
    }

    $filtered = array_values(array_filter(
        $items,
        static fn (mixed $item): bool => is_array($item)
            && (string) ($item['id'] ?? '') !== $pinnedId
            && (($item['__typename'] ?? '') !== 'Repost' || (string) ($item['repostOf']['id'] ?? '') !== $pinnedId)
    ));
    $target['__svPinned'] = true;

    return array_merge([$target], $filtered);
}

/**
 * Turn any filled post row into a pinned row using the exact PinnedBadge and
 * PostContextRow markup captured from React.
 */
function heySvApplyPinned(string $html, ?array $pinnedMeta, bool $hasGroup): string
{
    if (!is_array($pinnedMeta)) {
        return $html;
    }

    if ($hasGroup) {
        $trailing = (string) ($pinnedMeta['trailing'] ?? '');

        if ($trailing === '') {
            return $html;
        }

        // PostContextRow with group has data-parts="1"; insert · + PinnedBadge
        // before its closing </div> and bump data-parts to 2.
        $pos = strpos($html, 'data-parts="1">');

        if ($pos === false) {
            return $html;
        }

        $afterStart = $pos + strlen('data-parts="1">');
        $depth = 1;
        $cursor = $afterStart;
        $len = strlen($html);

        while ($depth > 0 && $cursor < $len) {
            $nextOpen = strpos($html, '<div', $cursor);
            $nextClose = strpos($html, '</div>', $cursor);

            if ($nextClose === false) {
                return $html;
            }

            if ($nextOpen !== false && $nextOpen < $nextClose) {
                $depth++;
                $cursor = $nextOpen + 4;
            } else {
                $depth--;
                if ($depth === 0) {
                    $updated = substr($html, 0, $pos)
                        . 'data-parts="2">'
                        . substr($html, $afterStart, $nextClose - $afterStart)
                        . $trailing
                        . substr($html, $nextClose);

                    return $updated;
                }
                $cursor = $nextClose + 6;
            }
        }

        return $html;
    }

    $contextAlone = (string) ($pinnedMeta['contextAlone'] ?? '');
    $unpinnedInner = (string) ($pinnedMeta['unpinnedInner'] ?? '');
    $pinnedInner = (string) ($pinnedMeta['pinnedInner'] ?? '');

    if ($contextAlone === '') {
        return $html;
    }

    $updated = preg_replace('/(<article\b[^>]*>)/i', '$1' . $contextAlone, $html, 1) ?? $html;

    if ($unpinnedInner !== '' && $pinnedInner !== '' && $unpinnedInner !== $pinnedInner) {
        $needle = 'class="' . $unpinnedInner . '"';
        $idx = strpos($updated, $needle);

        if ($idx !== false) {
            $updated = substr($updated, 0, $idx)
                . 'class="' . $pinnedInner . '"'
                . substr($updated, $idx + strlen($needle));
        }
    }

    return $updated;
}

/** Livepeer's Time: m:ss, or h:mm:ss past an hour. */
function heySvVideoClock(int $seconds): string
{
    $seconds = max(0, $seconds);
    $hours = intdiv($seconds, 3600);
    $minutes = intdiv($seconds % 3600, 60);
    $rest = $seconds % 60;

    return $hours > 0
        ? sprintf('%d:%02d:%02d', $hours, $minutes, $rest)
        : sprintf('%d:%02d', $minutes, $rest);
}

/** @return list<int> video durations in the order their tiles appear in the row */
function heySvRowVideoDurations(mixed $node, int $depth = 0): array
{
    if (!is_array($node) || $depth > 3) {
        return [];
    }

    $out = [];
    $video = $node['metadata']['video'] ?? null;

    if (($node['metadata']['__typename'] ?? '') === 'VideoMetadata' && is_array($video)) {
        $out[] = (int) round((float) ($video['durationSeconds'] ?? $video['duration'] ?? 0));
    }

    foreach (['quoteOf'] as $key) {
        $out = array_merge($out, heySvRowVideoDurations($node[$key] ?? null, $depth + 1));
    }

    return $out;
}

/**
 * A feed video tile shows LazyVideo's poster button only until the player
 * chunk mounts; once React is up the reader sees Video.tsx's player at rest:
 * the poster letterboxed inside the frame, the play badge and the control bar.
 * The layer shows that resting player (no src, nothing is downloaded).
 */
/** Direct public video URLs for a row's video attachments (SEO `<video src>` with preload="none"). */
function heySvRowVideoUrls(array $post): array
{
    $urls = [];
    $meta = is_array($post['metadata'] ?? null) ? $post['metadata'] : [];
    $primary = is_string($meta['video']['item'] ?? null) ? heySvSanitizeStorageUrl($meta['video']['item']) : '';
    if ($primary !== '' && preg_match('#^https?://#i', $primary) === 1) {
        $urls[] = $primary;
    }
    foreach ((array) ($meta['attachments'] ?? []) as $att) {
        if (!is_array($att) || ($att['__typename'] ?? '') !== 'MediaVideo') {
            continue;
        }
        $uri = is_string($att['item'] ?? null) ? heySvSanitizeStorageUrl($att['item']) : '';
        if ($uri !== '' && preg_match('#^https?://#i', $uri) === 1 && !in_array($uri, $urls, true)) {
            $urls[] = $uri;
        }
    }

    return $urls;
}

function heySvMountVideoPlayers(string $html, array $item, array $labels, string $tier): string
{
    static $template = null;
    $template ??= (string) @file_get_contents(__DIR__ . '/serverViewVideoPlayer.html');

    if ($template === '' || !str_contains($html, 'object-cover')) {
        return $html;
    }

    $target = is_array($item['repostOf'] ?? null) ? $item['repostOf'] : $item;
    $durations = heySvRowVideoDurations($target);
    $videoUrls = heySvRowVideoUrls($target);
    $index = 0;
    // resolveVideoPosterTransform: a phone (≤780 device px) takes the 780px poster.
    $posterTransform = $tier === 'mobile' ? 'tr:w-780,f-auto,q-85' : 'tr:w-1000,f-auto,q-85';

    return preg_replace_callback(
        '#<button aria-label="[^"]*" class="relative flex h-full w-full items-center justify-center overflow-hidden rounded-\[inherit\] bg-surface-inset dark:bg-surface-raised" type="button" style="aspect-ratio: ([^";]+);"><img [^>]*?src="([^"]+)"[^>]*>.*?</button>#s',
        static function (array $match) use ($template, $durations, $videoUrls, &$index, $labels, $posterTransform): string {
            $duration = $durations[$index] ?? 0;
            $videoUrl = $videoUrls[$index] ?? '';
            $index++;
            $poster = preg_replace('#/tr:[^/]+/#', "/$posterTransform/", html_entity_decode($match[2]), 1) ?? $match[2];
            $time = '0:00 / ' . heySvVideoClock($duration);

            return strtr($template, [
                '{{ratio}}' => $match[1],
                '{{poster}}' => heySvEscape($poster),
                '{{srcAttr}}' => $videoUrl !== '' ? ' src="' . heySvEscape($videoUrl) . '"' : '',
                '{{valuetext}}' => "0 seconds of $duration seconds",
                '{{duration}}' => (string) $duration,
                '{{time}}' => $time,
                '{{play}}' => heySvEscape((string) ($labels['play'] ?? '')),
                '{{seek}}' => heySvEscape((string) ($labels['seek'] ?? '')),
                '{{mute}}' => heySvEscape((string) ($labels['mute'] ?? '')),
                '{{reels}}' => heySvEscape((string) ($labels['reels'] ?? '')),
            ]);
        },
        $html
    ) ?? $html;
}
