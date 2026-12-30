<?php

declare(strict_types=1);

require __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/postMetadataSelection.inc.php';

const HEY_APP_ADDRESS = '0x1eFA8F82d9E919F6b6A5f1701131c9Cb1a943BAA';
const RSS_ITEM_LIMIT = 20;

$siteUrl = resolveSiteUrl();
$username = trim((string) ($_GET['username'] ?? ''));
$address = trim((string) ($_GET['address'] ?? ''));

if ($username === '' && $address === '') {
    http_response_code(400);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Missing username or address';
    exit;
}

$request = $username !== ''
    ? ['username' => ['localName' => $username]]
    : ['address' => $address];

$query = <<<'GQL'
query ProfileRssAccount($request: AccountRequest!) {
  account(request: $request) {
    address
    owner
    metadata { name bio }
    username(request: { autoResolve: true }) {
      localName
      namespace
      value
    }
  }
}
GQL;

$metadataSelection = OG_POST_METADATA_SELECTION;
$postsQuery = <<<GQL
query ProfileRssFeed(\$request: PostsRequest!) {
  posts(request: \$request) {
    items {
      __typename
      ... on Post {
        slug
        timestamp
        isDeleted
        metadata { {$metadataSelection} }
      }
      ... on Repost {
        timestamp
        repostOf {
          slug
          timestamp
          isDeleted
          metadata { {$metadataSelection} }
        }
      }
    }
  }
}
GQL;

function sendRssError(int $status, string $message): void
{
    http_response_code($status);
    header('Content-Type: text/plain; charset=utf-8');
    echo $message;
    exit;
}

function rfc822Date(string $value): string
{
    try {
        return (new DateTimeImmutable($value))->format(DateTimeInterface::RSS);
    } catch (Throwable) {
        return gmdate(DateTimeInterface::RSS);
    }
}

try {
    $data = graphqlFetch($query, ['request' => $request]);
    $account = is_array($data['account'] ?? null) ? $data['account'] : null;

    if ($account === null || isDeletedAccount($account)) {
        sendRssError(404, 'Account not found');
    }

    $info = resolveAccountInfo($account);
    $accountAddress = trim((string) ($account['address'] ?? ''));
    $channelUrl = $siteUrl . $info['canonicalPath'];
    $channelTitle = $info['displayName'] . ' (@' . $info['usernameLabel'] . ') on Hey';
    $channelDescription = truncatePlainText(
        markdownToPlainText((string) ($account['metadata']['bio'] ?? '')),
        280
    );
    if ($channelDescription === '') {
        $channelDescription = 'Posts by ' . $channelTitle;
    }

    $itemsXml = '';
    if ($accountAddress !== '') {
        $postsData = graphqlFetch($postsQuery, [
            'request' => [
                'filter' => [
                    'apps' => [HEY_APP_ADDRESS],
                    'authors' => [$accountAddress],
                    'postTypes' => ['ROOT', 'QUOTE']
                ],
                'pageSize' => 'FIFTY'
            ]
        ]);
        $feedItems = is_array($postsData['posts']['items'] ?? null)
            ? $postsData['posts']['items']
            : [];

        $count = 0;
        foreach ($feedItems as $feedItem) {
            if ($count >= RSS_ITEM_LIMIT) {
                break;
            }

            $target = resolveTargetPost(is_array($feedItem) ? $feedItem : null);
            if ($target === null || !empty($target['isDeleted'])) {
                continue;
            }

            $slug = trim((string) ($target['slug'] ?? ''));
            if ($slug === '') {
                continue;
            }

            $postData = resolvePostData($target['metadata'] ?? null);
            $plain = markdownToPlainText((string) ($postData['content'] ?? ''));
            $itemUrl = $siteUrl . '/posts/' . $slug;
            $pubDate = rfc822Date((string) ($target['timestamp'] ?? ''));
            $description = escapeHtml(truncatePlainText($plain !== '' ? $plain : 'Post on Hey', 500));

            $itemsXml .= "\n    <item>"
                . "\n      <link>" . escapeHtml($itemUrl) . '</link>'
                . "\n      <guid isPermaLink=\"true\">" . escapeHtml($itemUrl) . '</guid>'
                . "\n      <pubDate>" . escapeHtml($pubDate) . '</pubDate>'
                . "\n      <description>" . $description . '</description>'
                . "\n    </item>";
            $count++;
        }
    }

    $xml = '<?xml version="1.0" encoding="UTF-8"?>'
        . "\n<rss version=\"2.0\">"
        . "\n  <channel>"
        . "\n    <title>" . escapeHtml($channelTitle) . '</title>'
        . "\n    <link>" . escapeHtml($channelUrl) . '</link>'
        . "\n    <description>" . escapeHtml($channelDescription) . '</description>'
        . "\n    <language>en</language>"
        . $itemsXml
        . "\n  </channel>"
        . "\n</rss>\n";

    http_response_code(200);
    header('Content-Type: application/rss+xml; charset=utf-8');
    header('Cache-Control: public, max-age=120, s-maxage=600, stale-while-revalidate=3600');
    echo $xml;
    exit;
} catch (Throwable $error) {
    $status = resolveGraphqlErrorStatus($error);
    sendRssError($status, $status === 404 ? 'Account not found' : 'Upstream error');
}
