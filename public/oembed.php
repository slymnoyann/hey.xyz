<?php

declare(strict_types=1);

require __DIR__ . '/og/bootstrap.php';
require_once __DIR__ . '/og/postMetadataSelection.inc.php';

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
    http_response_code(204);
    exit;
}

$format = strtolower(trim((string) ($_GET['format'] ?? 'json')));
if ($format !== '' && $format !== 'json') {
    http_response_code(501);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Only format=json is supported'], JSON_UNESCAPED_SLASHES);
    exit;
}

$siteUrl = resolveSiteUrl();
$rawUrl = trim((string) ($_GET['url'] ?? ''));

if ($rawUrl === '') {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Missing url parameter'], JSON_UNESCAPED_SLASHES);
    exit;
}

$parsed = parse_url($rawUrl);
if (!is_array($parsed) || empty($parsed['host']) || empty($parsed['path'])) {
    http_response_code(400);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'Invalid url'], JSON_UNESCAPED_SLASHES);
    exit;
}

$urlHost = strtolower((string) $parsed['host']);
$allowedHosts = resolveOembedAllowedHosts();

if (!in_array($urlHost, $allowedHosts, true)) {
    http_response_code(404);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['error' => 'URL is not a Hey page'], JSON_UNESCAPED_SLASHES);
    exit;
}

$path = trim((string) $parsed['path'], '/');

/**
 * @return array<string, mixed>
 */
function oembedBase(string $siteUrl): array
{
    return [
        'cache_age' => 86400,
        'provider_name' => 'Hey',
        'provider_url' => $siteUrl,
        'version' => '1.0'
    ];
}

function sendOembed(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: public, max-age=300, s-maxage=3600');
    echo json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE);
    exit;
}

/** Hey Social Payment post rules — do not block public embed. */
/**
 * @param array<string, mixed> $post
 */
function isPostEmbeddable(array $post): bool
{
    if (!empty($post['isDeleted'])) {
        return false;
    }

    $rulesNode = is_array($post['rules'] ?? null) ? $post['rules'] : [];
    $required = is_array($rulesNode['required'] ?? null) ? $rulesNode['required'] : [];
    $anyOf = is_array($rulesNode['anyOf'] ?? null) ? $rulesNode['anyOf'] : [];
    $rules = array_merge($required, $anyOf);

    foreach ($rules as $rule) {
        if (!is_array($rule)) {
            continue;
        }

        $type = strtoupper(trim((string) ($rule['type'] ?? '')));
        $address = strtolower(trim((string) ($rule['address'] ?? '')));

        if ($type === 'FOLLOWERS_ONLY') {
            return false;
        }

        if ($type === 'UNKNOWN' && !in_array($address, HEY_SOCIAL_PAYMENT_POST_RULES, true)) {
            return false;
        }
    }

    return true;
}

try {
    if (preg_match('/^posts\/([A-Za-z0-9]+)$/', $path, $matches) === 1) {
        $slug = $matches[1];
        $metadataSelection = OG_POST_METADATA_SELECTION;
        $query = <<<GQL
query OembedPost(\$request: PostRequest!) {
  post(request: \$request) {
    __typename
    ... on Post {
      slug
      isDeleted
      rules {
        required { type address }
        anyOf { type address }
      }
      author {
        address
        owner
        username { localName value }
        metadata { name picture }
      }
      metadata { {$metadataSelection} }
    }
    ... on Repost {
      repostOf {
        slug
        isDeleted
        rules {
          required { type address }
          anyOf { type address }
        }
        author {
          address
          owner
          username { localName value }
          metadata { name picture }
        }
        metadata { {$metadataSelection} }
      }
    }
  }
}
GQL;
        $data = graphqlFetch($query, ['request' => ['post' => $slug]]);
        $targetPost = resolveTargetPost($data['post'] ?? null);

        if ($targetPost === null || !empty($targetPost['isDeleted']) || !isPostEmbeddable($targetPost)) {
            sendOembed(['error' => 'Post not found'], 404);
        }

        $author = is_array($targetPost['author'] ?? null) ? $targetPost['author'] : null;
        $authorInfo = resolveAccountInfo($author);
        $authorUrl = $siteUrl . $authorInfo['canonicalPath'];
        $canonicalSlug = trim((string) ($targetPost['slug'] ?? $slug));
        $canonicalUrl = $siteUrl . '/posts/' . $canonicalSlug;
        $embedUrl = $siteUrl . '/embed/posts/' . rawurlencode($canonicalSlug) . '?theme=light';
        $media = resolvePostOgMedia($targetPost, $author);
        $postData = resolvePostData($targetPost['metadata'] ?? null);
        $plain = markdownToPlainText((string) ($postData['content'] ?? ''));
        $title = buildPostShareTitle($author);
        $iframeTitle = truncatePlainText($plain !== '' ? $plain : $title, POST_OG_DESCRIPTION_MAX);
        $embedHeight = 320;
        $html = '<iframe src="' . escapeHtml($embedUrl) . '"'
            . ' width="550" height="' . $embedHeight . '"'
            . ' style="border:0;max-width:100%;overflow:hidden;border-radius:12px;"'
            . ' loading="lazy" allowfullscreen'
            . ' sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"'
            . ' referrerpolicy="strict-origin-when-cross-origin"'
            . ' title="' . escapeHtml($iframeTitle) . '"></iframe>'
            . '<noscript><a href="' . escapeHtml($canonicalUrl) . '">View on Hey</a></noscript>';

        sendOembed(array_merge(oembedBase($siteUrl), [
            'author_name' => $title,
            'author_url' => $authorUrl,
            'height' => $embedHeight,
            'html' => $html,
            'thumbnail_url' => $media['image'],
            'title' => $title,
            'type' => 'rich',
            'width' => 550
        ]));
    }

    if (preg_match('/^u\/([^\/]+)$/', $path, $matches) === 1
        || preg_match('/^account\/(0x[a-fA-F0-9]{40})$/', $path, $matches) === 1
    ) {
        $isUsername = str_starts_with($path, 'u/');
        $request = $isUsername
            ? ['username' => ['localName' => rawurldecode($matches[1])]]
            : ['address' => $matches[1]];
        $query = <<<'GQL'
query OembedProfile($request: AccountRequest!) {
  account(request: $request) {
    address
    owner
    metadata { name bio picture coverPicture }
    username(request: { autoResolve: true }) { localName value }
  }
}
GQL;
        $data = graphqlFetch($query, ['request' => $request]);
        $account = is_array($data['account'] ?? null) ? $data['account'] : null;
        if ($account === null) {
            sendOembed(['error' => 'Profile not found'], 404);
        }

        $info = resolveAccountInfo($account);
        $canonicalUrl = $siteUrl . $info['canonicalPath'];
        $image = resolveProfileOgImage($account);
        $bio = truncatePlainText(markdownToPlainText((string) ($account['metadata']['bio'] ?? '')), POST_OG_DESCRIPTION_MAX);
        $title = buildPostShareTitle($account);
        $html = '<blockquote class="hey-embed">'
            . '<p><strong>' . escapeHtml($title) . '</strong></p>'
            . ($bio !== '' ? '<p>' . escapeHtml($bio) . '</p>' : '')
            . '<p><a href="' . escapeHtml($canonicalUrl) . '">View on Hey</a></p>'
            . '</blockquote>';

        sendOembed(array_merge(oembedBase($siteUrl), [
            'author_name' => $title,
            'author_url' => $canonicalUrl,
            'height' => null,
            'html' => $html,
            'thumbnail_url' => $image,
            'title' => $title,
            'type' => 'rich',
            'width' => 550
        ]));
    }

    if (preg_match('/^g\/([A-Za-z0-9_-]{1,64})$/', $path, $matches) === 1) {
        $groupParam = $matches[1];
        $address = preg_match('/^0x[a-fA-F0-9]{40}$/', $groupParam) === 1
            ? $groupParam
            : (heyGroupAddressForSlug($groupParam) ?? '');
        if ($address === '') {
            sendOembed(['error' => 'Group not found'], 404);
        }
        $query = <<<'GQL'
query OembedGroup($request: GroupRequest!) {
  group(request: $request) {
    address
    metadata { name description coverPicture icon }
  }
}
GQL;
        $data = graphqlFetch($query, ['request' => ['group' => $address]]);
        $group = is_array($data['group'] ?? null) ? $data['group'] : null;
        if ($group === null) {
            sendOembed(['error' => 'Group not found'], 404);
        }

        $name = trim((string) ($group['metadata']['name'] ?? ''));
        if ($name === '') {
            $name = 'Group';
        }
        $canonicalUrl = $siteUrl . heyGroupPath($address);
        $description = truncatePlainText(
            markdownToPlainText((string) ($group['metadata']['description'] ?? '')),
            200
        );
        $image = resolveGroupOgImage($group);
        $html = '<blockquote class="hey-embed">'
            . '<p><strong>' . escapeHtml($name) . '</strong></p>'
            . ($description !== '' ? '<p>' . escapeHtml($description) . '</p>' : '')
            . '<p><a href="' . escapeHtml($canonicalUrl) . '">View on Hey</a></p>'
            . '</blockquote>';

        sendOembed(array_merge(oembedBase($siteUrl), [
            'author_name' => $name,
            'author_url' => $canonicalUrl,
            'height' => null,
            'html' => $html,
            'thumbnail_url' => $image,
            'title' => $name,
            'type' => 'rich',
            'width' => 550
        ]));
    }

    sendOembed(['error' => 'Unsupported Hey URL'], 404);
} catch (Throwable $error) {
    $status = resolveGraphqlErrorStatus($error);
    sendOembed(['error' => $status === 404 ? 'Not found' : 'Upstream error'], $status);
}
