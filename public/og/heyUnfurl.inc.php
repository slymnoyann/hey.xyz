<?php

declare(strict_types=1);

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/hiddenProfilePages.inc.php';
require_once __DIR__ . '/blockedPostApps.inc.php';
require_once __DIR__ . '/postMetadataSelection.inc.php';
require_once __DIR__ . '/stableOgCards.inc.php';

/**
 * Hey profile, post, and group URLs. These pages take longer than the unfurl
 * budget to render, so the preview is built from Lens instead of the HTML.
 *
 * @return array{kind:'profile'|'post'|'group', address?:string, slug?:string, username?:string}|null
 */
function heyUnfurlRoute(string $url): ?array
{
    $parts = parse_url($url);
    if (!is_array($parts)) {
        return null;
    }

    $host = strtolower((string) ($parts['host'] ?? ''));
    if ($host !== 'hey.xyz' && $host !== 'www.hey.xyz') {
        return null;
    }

    $path = trim((string) ($parts['path'] ?? ''), '/');
    $segments = $path === '' ? [] : explode('/', $path);
    $count = count($segments);

    if ($count === 2 && $segments[0] === 'u' && preg_match('/^[A-Za-z0-9_-]{1,64}$/', $segments[1]) === 1) {
        return ['kind' => 'profile', 'username' => $segments[1]];
    }

    if ($count === 2 && $segments[0] === 'account' && preg_match('/^0x[a-fA-F0-9]{40}$/', $segments[1]) === 1) {
        return ['kind' => 'profile', 'address' => $segments[1]];
    }

    if (
        ($count === 2 && $segments[0] === 'posts' && preg_match('/^[A-Za-z0-9]+$/', $segments[1]) === 1)
        || ($count === 3 && $segments[0] === 'posts' && $segments[2] === 'quotes' && preg_match('/^[A-Za-z0-9]+$/', $segments[1]) === 1)
        || ($count === 3 && $segments[0] === 'embed' && $segments[1] === 'posts' && preg_match('/^[A-Za-z0-9]+$/', $segments[2]) === 1)
    ) {
        $slug = $segments[0] === 'embed' ? $segments[2] : $segments[1];

        return ['kind' => 'post', 'slug' => $slug];
    }

    if ($count === 2 && $segments[0] === 'g' && preg_match('/^0x[a-fA-F0-9]{40}$/', $segments[1]) === 1) {
        return ['kind' => 'group', 'address' => $segments[1]];
    }

    return null;
}

/**
 * App pages whose HTML is the SPA shell. The preview comes from the same
 * titles the share cards already use, instead of fetching that shell.
 *
 * @return array{description:string, provider_name:string, thumbnail_url:string, title:string}|null
 */
function heyUnfurlKnownPage(string $url): ?array
{
    $parts = parse_url($url);

    if (!is_array($parts)) {
        return null;
    }

    $host = strtolower((string) ($parts['host'] ?? ''));

    if ($host !== 'hey.xyz' && $host !== 'www.hey.xyz') {
        return null;
    }

    $path = strtolower(trim((string) ($parts['path'] ?? ''), '/'));

    if ($path === 'stocks') {
        $path = 'stock';
    }

    if ($path === '') {
        return heyUnfurlPayload(
            DEFAULT_OG_TITLE,
            DEFAULT_DESCRIPTION,
            DEFAULT_OG_IMAGE
        );
    }

    $page = heyStaticMarketingPages()[$path] ?? null;

    if (is_array($page)) {
        return heyUnfurlPayload(
            heyStaticPageCardTitle((string) $page['title']),
            (string) $page['description'],
            heyStableOgCardUrl($path, HEY_CANONICAL_ORIGIN)
        );
    }

    $card = heyStableOgCards()[$path] ?? null;

    if (is_array($card)) {
        return heyUnfurlPayload(
            (string) $card['title'],
            (string) $card['description'],
            heyStableOgCardUrl($path, HEY_CANONICAL_ORIGIN)
        );
    }

    // A stock's own page (`/stock/<symbol>`).
    if (preg_match('#^stock/([a-z0-9][a-z0-9.-]{0,15})$#', $path, $match) === 1) {
        return heyUnfurlStock($match[1]);
    }

    // Bridge network detail pages (`/bridge/<slug>`).
    if (str_starts_with($path, 'bridge/')) {
        $slug = substr($path, strlen('bridge/'));
        if ($slug !== '' && !str_contains($slug, '/')) {
            $catalogPath = __DIR__ . '/bridgeNetworks.json';
            $catalog = is_readable($catalogPath)
                ? json_decode((string) file_get_contents($catalogPath), true)
                : null;
            $networks = is_array($catalog) && is_array($catalog['networks'] ?? null)
                ? $catalog['networks']
                : [];

            foreach ($networks as $network) {
                if (!is_array($network) || strtolower((string) ($network['slug'] ?? '')) !== $slug) {
                    continue;
                }

                $name = trim((string) ($network['name'] ?? ''));
                $title = trim((string) ($network['title'] ?? ''));
                $description = trim((string) ($network['description'] ?? ''));
                $cardFile = heyBakedCardFile('bridge', $slug) ?? '';
                $image = heyBakedCardUrl($cardFile, HEY_CANONICAL_ORIGIN, [
                    'title' => $name !== '' ? $name : 'Swap and bridge',
                    'description' => $description,
                    'kicker' => 'Bridge',
                    'subtitle' => 'hey.xyz/bridge/' . $slug
                ]);

                return heyUnfurlPayload(
                    $title !== '' ? $title : ($name !== '' ? $name : 'Bridge and swap on Hey'),
                    $description,
                    $image
                );
            }
        }
    }

    return null;
}

/**
 * A linked stock with its price and chart on the picture, from stored prices.
 *
 * @return array{description:string, provider_name:string, thumbnail_url:string, title:string}|null
 */
function heyUnfurlStock(string $rawSymbol): ?array
{
    require_once __DIR__ . '/stockCard.inc.php';

    try {
        $payload = stockBuildPayload($rawSymbol, TOKENIZED_STOCKS_DEFAULT_RANGE, true);
    } catch (Throwable $error) {
        error_log('stock unfurl unavailable: ' . $error->getMessage());

        return null;
    }

    $symbol = ltrim(trim((string) ($payload['symbol'] ?? '')), '$');
    $image = heyStockCardUrl($payload, HEY_CANONICAL_ORIGIN);

    if ($symbol === '' || $image === null) {
        return null;
    }

    return heyUnfurlPayload(
        heyStockSpokenName(trim((string) ($payload['name'] ?? '')) ?: $symbol) . ' ($' . $symbol . ')',
        'Tokenized stock on Base. See its price and chart, trade it, and read what people say about it on Hey.',
        $image
    );
}

/**
 * @param array{kind:'profile'|'post'|'group', address?:string, slug?:string, username?:string} $route
 * @return array{kind:'ok'|'missing'|'upstream', payload:array<string, string>|null}
 */
function heyUnfurlFetch(array $route): array
{
    if ($route['kind'] === 'profile' && isset($route['username']) && isHeyHiddenProfileUsername($route['username'])) {
        return ['kind' => 'missing', 'payload' => null];
    }

    try {
        if ($route['kind'] === 'profile') {
            return heyUnfurlProfile($route);
        }

        if ($route['kind'] === 'post') {
            return heyUnfurlPost((string) ($route['slug'] ?? ''));
        }

        return heyUnfurlGroup((string) ($route['address'] ?? ''));
    } catch (Throwable $error) {
        return [
            'detail' => $error->getMessage(),
            'kind' => 'upstream',
            'payload' => null
        ];
    }
}

/**
 * @param array{kind:'profile'|'post'|'group', address?:string, slug?:string, username?:string} $route
 * @return array{kind:'ok'|'missing', payload:array<string, string>|null}
 */
function heyUnfurlProfile(array $route): array
{
    $request = isset($route['address'])
        ? ['address' => $route['address']]
        : ['username' => ['localName' => (string) ($route['username'] ?? '')]];

    $result = graphqlFetch(
        <<<'GRAPHQL'
        query HeyUnfurlProfile($request: AccountRequest!) {
          account(request: $request) {
            owner
            username { localName value }
            metadata { name bio picture coverPicture }
          }
        }
        GRAPHQL,
        ['request' => $request]
    );

    return heyUnfurlProfileFromData($result);
}

/**
 * graphqlFetch already returns the GraphQL data object. There is no data wrapper.
 *
 * @param array<string, mixed> $data
 * @return array{kind:'ok'|'missing', payload:array<string, string>|null}
 */
function heyUnfurlProfileFromData(array $data): array
{
    $account = $data['account'] ?? null;
    if (!is_array($account) || isDeletedAccount($account)) {
        return ['kind' => 'missing', 'payload' => null];
    }

    $info = resolveAccountInfo($account);
    $displayName = (string) ($info['displayName'] ?? '');
    $handle = ltrim((string) ($info['usernameLabel'] ?? ''), '@');
    $title = $displayName !== '' && $handle !== ''
        ? $displayName . ' (@' . $handle . ') • Hey'
        : ($displayName !== '' ? $displayName . ' • Hey' : '@' . $handle . ' • Hey');
    $bio = truncatePlainText(markdownToPlainText((string) ($account['metadata']['bio'] ?? '')), POST_OG_DESCRIPTION_MAX);
    $image = resolveProfileCoverOgImage($account);
    if ($image === '' || $image === DEFAULT_OG_IMAGE) {
        $image = resolveProfileOgImage($account);
    }
    if ($image === '' || $image === DEFAULT_OG_IMAGE || $image === DEFAULT_AVATAR) {
        $image = heyOgCardUrl([
            'title' => $displayName !== '' ? $displayName : '@' . $handle,
            'description' => $bio,
            'kicker' => 'Profile',
            'subtitle' => $handle !== '' ? '@' . $handle : 'hey.xyz'
        ]);
    }

    return ['kind' => 'ok', 'payload' => heyUnfurlPayload($title, $bio, $image)];
}

/**
 * @return array{kind:'ok'|'missing', payload:array<string, string>|null}
 */
function heyUnfurlPost(string $slug): array
{
    if ($slug === '') {
        return ['kind' => 'missing', 'payload' => null];
    }

    $selection = OG_POST_METADATA_SELECTION;
    $result = graphqlFetch(
        <<<GRAPHQL
        query HeyUnfurlPost(\$request: PostRequest!) {
          post(request: \$request) {
            __typename
            ... on Post {
              isDeleted
              app { address }
              author {
                owner
                username { localName value }
                metadata { name picture }
              }
              metadata { {$selection} }
            }
            ... on Repost {
              isDeleted
              app { address }
              author {
                owner
                username { localName value }
                metadata { name picture }
              }
              repostOf {
                ... on Post {
                  isDeleted
                  app { address }
                  author {
                    owner
                    username { localName value }
                    metadata { name picture }
                  }
                  metadata { {$selection} }
                }
              }
            }
          }
        }
        GRAPHQL,
        ['request' => ['post' => $slug]]
    );

    return heyUnfurlPostFromData($result);
}

/**
 * @param array<string, mixed> $data
 * @return array{kind:'ok'|'missing', payload:array<string, string>|null}
 */
function heyUnfurlPostFromData(array $data): array
{
    $post = $data['post'] ?? null;
    if (!is_array($post)) {
        return ['kind' => 'missing', 'payload' => null];
    }

    if (heyPostIsFromBlockedApp($post)) {
        return ['kind' => 'missing', 'payload' => null];
    }

    if (($post['__typename'] ?? '') === 'Repost' && is_array($post['repostOf'] ?? null)) {
        $post = $post['repostOf'];
    }

    if (($post['isDeleted'] ?? false) === true || isDeletedAccount(is_array($post['author'] ?? null) ? $post['author'] : null)) {
        return ['kind' => 'missing', 'payload' => null];
    }

    $author = is_array($post['author'] ?? null) ? $post['author'] : null;
    $metadata = is_array($post['metadata'] ?? null) ? $post['metadata'] : null;
    $postData = resolvePostData($metadata);
    $content = truncatePlainText((string) ($postData['content'] ?? ''), POST_OG_DESCRIPTION_MAX);
    $info = resolveAccountInfo($author);
    $handle = ltrim((string) ($info['usernameLabel'] ?? ''), '@');
    $title = buildPostShareTitle($author);
    $media = resolvePostOgMedia($post, $author);
    $image = (string) ($media['image'] ?? '');
    if ($image === '' || $image === DEFAULT_OG_IMAGE) {
        $image = heyOgCardUrl([
            'title' => $title,
            'description' => $content,
            'kicker' => 'Post',
            'subtitle' => $handle !== '' ? '@' . $handle : 'hey.xyz'
        ]);
    }

    return ['kind' => 'ok', 'payload' => heyUnfurlPayload($title, $content, $image)];
}

/**
 * @return array{kind:'ok'|'missing', payload:array<string, string>|null}
 */
function heyUnfurlGroup(string $address): array
{
    if ($address === '') {
        return ['kind' => 'missing', 'payload' => null];
    }

    $result = graphqlFetch(
        <<<'GRAPHQL'
        query HeyUnfurlGroup($request: GroupRequest!) {
          group(request: $request) {
            address
            metadata { name description icon coverPicture }
          }
        }
        GRAPHQL,
        ['request' => ['group' => $address]]
    );

    return heyUnfurlGroupFromData($result);
}

/**
 * @param array<string, mixed> $data
 * @return array{kind:'ok'|'missing', payload:array<string, string>|null}
 */
function heyUnfurlGroupFromData(array $data): array
{
    $group = $data['group'] ?? null;
    if (!is_array($group)) {
        return ['kind' => 'missing', 'payload' => null];
    }

    $name = trim((string) ($group['metadata']['name'] ?? ''));
    if ($name === '') {
        return ['kind' => 'missing', 'payload' => null];
    }

    $description = truncatePlainText(markdownToPlainText((string) ($group['metadata']['description'] ?? '')), POST_OG_DESCRIPTION_MAX);
    $image = resolveGroupOgImage($group);
    if ($image === '' || $image === DEFAULT_OG_IMAGE) {
        $image = heyOgCardUrl([
            'title' => $name,
            'description' => $description,
            'kicker' => 'Group',
            'subtitle' => 'hey.xyz'
        ]);
    }

    return ['kind' => 'ok', 'payload' => heyUnfurlPayload($name . ' • Hey', $description, $image)];
}

/**
 * @return array<string, string>
 */
function heyUnfurlPayload(string $title, string $description, string $image): array
{
    $payload = [
        'provider_name' => 'Hey',
        'title' => $title
    ];

    if ($description !== '') {
        $payload['description'] = $description;
    }

    if ($image !== '' && $image !== DEFAULT_AVATAR) {
        $payload['thumbnail_url'] = $image;
    }

    return $payload;
}
